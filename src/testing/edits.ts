import * as fc from "fast-check";
import { cleanRichText } from "../model/cleanRichText.ts";
import { deleteChapters, moveChapter, splitChapterAt } from "../model/chapters.ts";
import { INKS, SHEET, type Stroke } from "../model/drawing.ts";
import { setGoal, UNITS } from "../model/goal.ts";
import { chooseGuide, GUIDE_IDS } from "../model/guide.ts";
import { CIRCLES, cleanHub } from "../model/hub.ts";
import {
  addIdea,
  addIdeaToScene,
  addNoteOn,
  addStroke,
  deleteIdea,
  editIdea,
  eraseStrokes,
  mergeIdeas,
  moveIdeas,
  orderIdea,
  endBelonging,
  linkToStory,
  promoteToScene,
  promoteToTag,
  relateParts,
  tagIdea,
  unlinkFromStory,
  resolveIdeas,
  reopenIdea,
} from "../model/ideas.ts";
import { addLinkedIdea, labelLink, linkIdeas, unlinkIdeas, type Pair } from "../model/ideaLinks.ts";
import {
  highlightsIn,
  addNote,
  linkPassage,
  moveNote,
  unlinkPassage,
  PASSAGE_FIELDS,
  type Passage,
  type PassageField,
  markChecked,
  setSource,
} from "../model/passages.ts";
import {
  addPicture,
  chooseScenePicture,
  namePicture,
  picturesOf,
  removePicture,
} from "../model/pictures.ts";
import { allChapters } from "../model/placement.ts";
import { recolor } from "../model/recolor.ts";
import { findMatches, REPLACE_FIELDS, replaceMatches } from "../model/replaceWords.ts";
import { addSceneAt, moveScenes, stepScenes, type SceneSpot } from "../model/sceneOrder.ts";
import {
  type Became,
  addChapter,
  addScene,
  deleteScenes,
  editChapter,
  editScene,
  editSynopsis,
  renameStory,
  type Story,
  type StoryEdit,
  weighScene,
  WHOLE_BOOK,
} from "../model/story.ts";
import {
  addStamp,
  clearStamps,
  clickStamp,
  putStamp,
  removeStamp,
  stampTags,
} from "../model/stamps.ts";
import { STAMPS } from "../model/stampKinds.ts";
import { withStampTag } from "../model/utilityTags.ts";
import { chooseKind, STORY_KINDS } from "../model/storyKind.ts";
import {
  addTaggedScene,
  editTagLink,
  linkTag,
  linkTagNamed,
  unlinkTag,
  unlinkTags,
  writeScene,
} from "../model/tagLinks.ts";
import { moveProse, type ProsePlace } from "../model/moveProse.ts";
import { mergeTags } from "../model/tagMerge.ts";
import { addTag, deleteTag, editTag, recolorTag } from "../model/tags.ts";
import { IDEA_TYPE_IDS, TAG_TYPE_IDS } from "../model/tagTypes.ts";

export const PARTS = ["chapters", "scenes", "tags", "ideas"] as const;
type Part = (typeof PARTS)[number];

/** One edit of any story. It says what it does when a test fails. */
export interface AnyEdit {
  /** The only things of which it may add or remove one. It loses and doubles nothing else. */
  readonly mayChange: Part | null;
  readonly run: (story: Story) => Story;
  readonly toString: () => string;
}

/** Picks one of a list, whatever is in it by then, or now and then something that isn't there. */
type Pick = (things: readonly { readonly id: string }[]) => string;

const pick: fc.Arbitrary<Pick> = fc.nat({ max: 30 }).map((n) => {
  const choose: Pick = (things) =>
    n % 10 === 9 ? "gone" : (things[n % things.length]?.id ?? "gone");
  return Object.assign(choose, { [fc.toStringMethod]: () => `number ${n}` });
});

/** The passage that an idea was linked to last. */
function lastPassage({ ideas }: Story, choose: Pick): string {
  const id = choose(ideas);
  return ideas.find((idea) => idea.id === id)?.passages.at(-1)?.id ?? "gone";
}

const tagTypeId = fc.constantFrom(...TAG_TYPE_IDS);

// Few names, so that they often meet.
const name = fc.constantFrom("Mara", "mara ", "Fog", "", "  ", "The storm");
const words = fc.oneof(name, fc.string({ unit: "grapheme", maxLength: 100 }));
const rich = fc.constantFrom("", "<p>Fog</p>", "<p><b>Dark.</b></p>");
const intensity = fc.oneof(
  // A tag that stays at zero never matters, which the app tells apart.
  fc.constant(0),
  fc.integer({ min: -10, max: 10 }).map((n) => n / 2),
  fc.constantFrom(null, 0.3, 7, -5.5, Number.NaN),
);
const pixels = fc.double({ min: -5000, max: 5000, noNaN: true });
const anyColor = fc.constantFrom("#f6c9c9" as const, "#2a4a7a" as const);
const direction = fc.constantFrom("earlier" as const, "later" as const);

/** Any stroke that can be drawn. */
export const anyStroke: fc.Arbitrary<Stroke> = fc.record({
  tool: fc.constantFrom("pen", "marker", "eraser"),
  ink: fc.constantFrom(...INKS),
  width: fc.integer({ min: 1, max: 400 }).map((tenths) => tenths / 10),
  points: fc.array(
    fc.record({ x: fc.nat({ max: SHEET.width }), y: fc.nat({ max: SHEET.height }) }),
    { minLength: 1, maxLength: 8 },
  ),
});

const orSame = <Thing, Problem>(story: Story, edit: StoryEdit<Thing, Problem>) =>
  edit.ok ? edit.story : story;

function edit<Values extends unknown[]>(
  what: string,
  mayChange: Part | null,
  values: { [Key in keyof Values]: fc.Arbitrary<Values[Key]> },
  run: (story: Story, ...given: Values) => Story | StoryEdit<unknown, unknown>,
): fc.Arbitrary<AnyEdit> {
  return fc.tuple<Values>(...values).map((given) => ({
    mayChange,
    run: (story) => {
      const result = run(story, ...given);
      return "ok" in result ? orSame(story, result) : result;
    },
    toString: () => `${what} ${fc.stringify(given)}`,
  }));
}

const scenePart = fc.constantFrom("start", "end");
const newScene = fc.constantFrom("after", "unplaced");

/** Moves the whole text of a scene. Cutting out a part of one is the work of the editor. */
function moveAll(story: Story, id: string, to: ProsePlace) {
  const from = story.scenes.find((scene) => scene.id === id)?.text ?? "";
  return moveProse(
    story,
    id,
    { from, moved: from, rest: "", hasBefore: false, hasAfter: false, notes: highlightsIn(from) },
    to,
  );
}

const spotKind = fc.constantFrom("before", "after", "endOf", "unplace");

function spotIn(
  story: Story,
  where: "before" | "after" | "endOf" | "unplace",
  target: Pick,
): SceneSpot {
  return {
    before: { before: target(story.scenes) },
    after: { after: target(story.scenes) },
    endOf: { endOf: target(allChapters(story)) },
    unplace: { endOf: null },
  }[where];
}

/** The whole of a text, as a passage. */
function allOf(story: Story, id: string, field: PassageField): Passage {
  const text = story.scenes.find((scene) => scene.id === id)?.[field] || "<p>Fog</p>";
  return {
    words: "Fog",
    highlighted: (idea) =>
      cleanRichText(`<mark data-n="${idea}">${text}</mark>`, { passages: (each) => each }),
  };
}

/** Two ideas, which are often linked already. */
function pairIn({ ideas, links }: Story, one: Pick, other: Pick): Pair {
  const named = links.map(({ between }) => ({ id: between.join(" ") }));
  const link = links.find(({ between }) => between.join(" ") === one(named));
  return link ? [link.between[1], link.between[0]] : [one(ideas), other(ideas)];
}

// More often than the rest, or most stories would stay nearly empty.
const adding = [
  edit("add a chapter", "chapters", [words], (story, title) => addChapter(story, { title }).story),
  edit(
    "add an unplaced chapter",
    "chapters",
    [words],
    (story, title) => addChapter(story, { title }, "unplacedChapters").story,
  ),
  edit("add a scene", "scenes", [fc.option(pick), words], (story, chapter, title) =>
    addScene(story, chapter && chapter(allChapters(story)), { title }),
  ),
  edit("add a tag", "tags", [name, fc.option(tagTypeId, { nil: undefined })], addTag),
  edit(
    "link a tag",
    null,
    [pick, pick, intensity, words, words],
    (story, scene, tag, strength, role, own) =>
      linkTag(story, scene(story.scenes), tag(story.tags), {
        ...{ intensity: strength, role, words: own },
      }),
  ),
  // Only a file has one so far.
  edit("a tag is the stamp with words", null, [pick], (story, tag) => {
    const id = tag(story.tags);
    if (story.tags.some(({ stamp: kind }) => kind === "words")) return story;
    const tags = story.tags.map((each) =>
      each.id === id ? { ...each, stamp: "words" as const } : each,
    );
    return { ...story, tags };
  }),
  edit("add an idea", "ideas", [words, fc.constantFrom(...IDEA_TYPE_IDS)], addIdea),
  edit("note on all of a scene", "ideas", [rich, pick], (story, text, scene) =>
    addNoteOn(story, text, { kind: "scene", id: scene(story.scenes) }),
  ),
  edit("note on a tag", "ideas", [rich, pick], (story, text, tag) =>
    addNoteOn(story, text, { kind: "tag", id: tag(story.tags) }),
  ),
  edit("relate scenes and a chapter", "ideas", [rich, pick, pick, pick], (story, text, ...at) =>
    relateParts(story, text, "relationship", [
      { kind: "scene", id: at[0](story.scenes) },
      { kind: "scene", id: at[1](story.scenes) },
      { kind: "chapter", id: at[2](allChapters(story)) },
    ]),
  ),
  edit("link ideas", null, [pick, pick, words], (story, one, other, label) =>
    linkIdeas(story, [one(story.ideas), other(story.ideas)], label),
  ),
  edit(
    "note on a scene",
    "ideas",
    [pick, fc.constantFrom(...PASSAGE_FIELDS)],
    (story, id, field) => {
      const scene = id(story.scenes);
      return addNote(story, scene, field, allOf(story, scene, field));
    },
  ),
];

/** A little of what an image has in a file. Nothing here looks at the image itself. */
const anyImage = fc
  .uint8Array({ minLength: 1, maxLength: 30 })
  .map((bytes) => `data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`);

/** Every way to change a story. Add new ones here, and the generated stories use them. */
export const anyEdit: fc.Arbitrary<AnyEdit> = fc.oneof(
  ...adding,
  ...adding,
  ...adding,
  edit("rename the story", null, [words], renameStory),
  edit("choose a guide", null, [fc.constantFrom(null, ...GUIDE_IDS)], chooseGuide),
  edit("choose the kind", null, [fc.constantFrom(...STORY_KINDS)], chooseKind),
  edit("write the synopsis", null, [rich], editSynopsis),
  edit(
    "open one with its own words in the hub",
    null,
    [fc.nat({ max: 7 }), words, fc.subarray([...CIRCLES])],
    (story, i, word, hidden) => {
      const change = (all: readonly string[]) => all.map((old, n) => (n === i ? word : old));
      const { inner, middle, outer } = story.hub;
      const hub = cleanHub({ inner: change(inner), middle: change(middle), outer, hidden });
      return { ...story, hub };
    },
  ),
  edit("edit a chapter", null, [pick, words], (story, chapter, title) =>
    editChapter(story, chapter(allChapters(story)), { title }),
  ),
  edit(
    "move a chapter",
    // The last one of the book leaves an empty one behind.
    "chapters",
    [
      pick,
      fc.constantFrom("before", "after", "chapters", "unplacedChapters", "track", "beside"),
      pick,
      fc.integer({ min: 0, max: 359 }),
    ],
    (story, chapter, where, target, at) => {
      if (where === "track" || where === "beside") {
        const { unplacedChapters: others } = story;
        const isBeside = where === "beside" && others.length > 0;
        const spot = { at, beside: isBeside ? { after: target(others) } : null };
        return moveChapter(story, chapter(allChapters(story)), spot);
      }
      const beside = target(allChapters(story));
      const spot =
        where === "before"
          ? { before: beside }
          : where === "after"
            ? { after: beside }
            : { endOf: where };
      return moveChapter(story, chapter(allChapters(story)), spot);
    },
  ),
  edit("split a chapter", "chapters", [pick], (story, scene) =>
    splitChapterAt(story, scene(story.scenes)),
  ),
  edit("delete a chapter", "chapters", [pick], (story, chapter) =>
    deleteChapters(story, [chapter(allChapters(story))]),
  ),
  edit("edit a scene", null, [pick, words, rich], (story, scene, title, precis) =>
    editScene(story, scene(story.scenes), { title, precis }),
  ),
  edit("write a scene that names a tag", null, [pick, rich, pick], (story, scene, text, tag) =>
    writeScene(story, scene(story.scenes), { text }, [tag(story.tags)]),
  ),
  edit("move a text to a scene", null, [pick, pick, scenePart], (story, scene, other, at) =>
    moveAll(story, scene(story.scenes), { scene: other(story.scenes), at }),
  ),
  edit("move a text to a new scene", "scenes", [pick, newScene], (story, scene, place) =>
    moveAll(story, scene(story.scenes), { newScene: place }),
  ),
  edit("move a text to the Jotter", "ideas", [pick], (story, scene) =>
    moveAll(story, scene(story.scenes), "jotter"),
  ),
  edit("weigh a scene", null, [pick, fc.constantFrom(1, 2, 3, 4)], (story, scene, importance) =>
    weighScene(story, scene(story.scenes), importance),
  ),
  edit(
    "set a target",
    null,
    [
      fc.constantFrom("story", "chapter", "scene"),
      pick,
      fc.constantFrom(...UNITS),
      fc.oneof(fc.nat({ max: 5000 }), fc.constantFrom(null, 0, -1, 0.5, 1e9)),
    ],
    (story, kind, of, unit, number) =>
      setGoal(
        story,
        kind === "story"
          ? { kind }
          : { kind, id: of(kind === "scene" ? story.scenes : allChapters(story)) },
        number === null ? null : { unit, number },
      ),
  ),
  edit("delete a scene", "scenes", [pick], (story, scene) =>
    deleteScenes(story, [scene(story.scenes)]),
  ),
  edit("add a scene at a place", "scenes", [spotKind, pick], (story, where, target) =>
    addSceneAt(story, spotIn(story, where, target)),
  ),
  edit(
    "move scenes",
    null,
    [fc.array(pick, { maxLength: 4 }), spotKind, pick],
    (story, scenes, where, target) =>
      moveScenes(
        story,
        scenes.map((scene) => scene(story.scenes)),
        spotIn(story, where, target),
      ),
  ),
  edit("step scenes", null, [fc.array(pick, { maxLength: 4 }), direction], (story, scenes, way) =>
    stepScenes(
      story,
      scenes.map((scene) => scene(story.scenes)),
      way,
    ),
  ),
  edit(
    "edit a tag",
    null,
    [pick, name, tagTypeId, fc.option(words)],
    (story, tag, to, type, icon) => editTag(story, tag(story.tags), { name: to, type, icon }),
  ),
  edit(
    "recolour a tag",
    null,
    [pick, fc.constantFrom("#d8eed8", "#abcdef", null)],
    (story, tag, color) => recolorTag(story, tag(story.tags), color),
  ),
  edit("delete a tag", "tags", [pick], (story, tag) => deleteTag(story, tag(story.tags))),
  edit("merge two tags", "tags", [pick, pick], (story, one, other) =>
    mergeTags(story, [one(story.tags), other(story.tags)]),
  ),
  edit("link a tag by its name", "tags", [pick, name], (story, scene, tag) =>
    linkTagNamed(story, scene(story.scenes), tag),
  ),
  edit(
    "edit a link",
    null,
    [pick, pick, intensity, words, fc.option(words, { nil: undefined })],
    (story, scene, tag, strength, role, own) =>
      editTagLink(story, scene(story.scenes), tag(story.tags), {
        ...{ intensity: strength, role, words: own },
      }),
  ),
  edit("unlink a tag", null, [pick, pick], (story, scene, tag) =>
    unlinkTag(story, scene(story.scenes), tag(story.tags)),
  ),
  edit("add a scene with a tag", "scenes", [pick, words], (story, tag, title) =>
    addTaggedScene(story, tag(story.tags), title),
  ),
  edit("unlink several tags", null, [pick, pick, pick, pick], (story, scene, tag, other, more) =>
    unlinkTags(story, [
      { scene: scene(story.scenes), tag: tag(story.tags) },
      { scene: other(story.scenes), tag: more(story.tags) },
    ]),
  ),
  edit(
    "replace words",
    null,
    [fc.constantFrom("a", "e", " ", "the"), fc.constantFrom("", "x", "a & b"), fc.boolean()],
    (story, sought, to, isWholeWords) => {
      const matches = findMatches(story, {
        ...{ words: sought, to, isWholeWords, isCaseMatched: false, fields: REPLACE_FIELDS },
        scope: { kind: "book", hasUnplaced: true },
      });
      return replaceMatches(story, matches, to);
    },
  ),
  edit("edit an idea", null, [pick, rich], (story, idea, text) =>
    editIdea(story, idea(story.ideas), { text }),
  ),
  edit("add a linked idea", "ideas", [pick, words, words], (story, idea, text, label) =>
    addLinkedIdea(story, idea(story.ideas), { text, type: "event", label }),
  ),
  edit("label a link", null, [pick, pick, words], (story, one, other, label) =>
    labelLink(story, pairIn(story, one, other), label),
  ),
  edit("unlink ideas", null, [pick, pick], (story, one, other) =>
    unlinkIdeas(story, pairIn(story, one, other)),
  ),
  edit("draw on an idea", null, [pick, anyStroke], (story, idea, stroke) =>
    addStroke(story, idea(story.ideas), stroke),
  ),
  edit("erase a sketch", null, [pick, fc.constantFrom("last", "all")], (story, idea, which) =>
    eraseStrokes(story, idea(story.ideas), which),
  ),
  edit("resolve an idea", null, [pick], (story, idea) => resolveIdeas(story, [idea(story.ideas)])),
  edit("reopen an idea", null, [pick], (story, idea) => reopenIdea(story, idea(story.ideas))),
  edit("tag an idea", null, [pick, pick], (story, idea, tag) =>
    tagIdea(story, idea(story.ideas), tag(story.tags)),
  ),
  edit("link an idea to a scene", null, [pick, pick], (story, idea, scene) =>
    linkToStory(story, idea(story.ideas), { kind: "scene", id: scene(story.scenes) }),
  ),
  edit("link an idea to the book", null, [pick], (story, idea) =>
    linkToStory(story, idea(story.ideas), WHOLE_BOOK),
  ),
  edit("add an idea without a place", "ideas", [words], (story, text) =>
    addIdea(story, text, "event", null),
  ),
  edit("link an idea to a chapter", null, [pick, pick], (story, idea, chapter) =>
    linkToStory(story, idea(story.ideas), { kind: "chapter", id: chapter(allChapters(story)) }),
  ),
  edit("end a direct link", null, [pick, pick], (story, id, link) => {
    const idea = story.ideas.find((each) => each.id === id(story.ideas));
    return endBelonging(story, idea?.id ?? "gone", link(idea?.belongsTo ?? []));
  }),
  edit("unlink an idea", null, [pick, pick], (story, id, link) => {
    const idea = story.ideas.find((each) => each.id === id(story.ideas));
    const links = [
      ...(idea?.became ?? []),
      ...(idea?.tags ?? []).map((tag): Became => ({ kind: "tag", id: tag })),
    ];
    const thing = links.find((each) => each.id === link(links)) ?? { kind: "tag", id: "gone" };
    return unlinkFromStory(story, idea?.id ?? "gone", thing);
  }),
  edit(
    "move ideas",
    null,
    [fc.array(fc.tuple(pick, pixels, pixels), { maxLength: 4 })],
    (story, spots) =>
      moveIdeas(
        story,
        spots.map(([idea, x, y]) => ({ id: idea(story.ideas), x, y })),
      ),
  ),
  edit("order an idea", null, [pick, pick], (story, idea, other) =>
    orderIdea(story, idea(story.ideas), other(story.ideas)),
  ),
  edit("merge ideas", "ideas", [fc.array(pick, { maxLength: 4 })], (story, ideas) =>
    mergeIdeas(
      story,
      ideas.map((idea) => idea(story.ideas)),
    ),
  ),
  edit("move a note", null, [pick, fc.constantFrom(...PASSAGE_FIELDS)], (story, id, field) => {
    const note = story.ideas.find((idea) => idea.id === id(story.ideas));
    const passage = note?.passages.at(-1);
    const scene = passage?.scene ?? "gone";
    return moveNote(story, passage?.id ?? "gone", field, allOf(story, scene, field));
  }),
  edit(
    "link a passage",
    null,
    [pick, pick, fc.constantFrom(...PASSAGE_FIELDS)],
    (story, idea, scene, field) => {
      const id = scene(story.scenes);
      return linkPassage(story, idea(story.ideas), id, field, allOf(story, id, field));
    },
  ),
  edit("unlink a passage", null, [pick], (story, id) =>
    unlinkPassage(story, lastPassage(story, id)),
  ),
  edit("turn a note into a source", null, [pick, fc.boolean()], (story, id, isSource) =>
    setSource(story, lastPassage(story, id), isSource),
  ),
  edit("check a source", null, [pick], (story, id) => markChecked(story, lastPassage(story, id))),
  edit("delete an idea", "ideas", [pick], (story, idea) => deleteIdea(story, idea(story.ideas))),
  edit("make a scene of an idea", "scenes", [pick], (story, idea) =>
    promoteToScene(story, idea(story.ideas)),
  ),
  edit("make a tag of an idea", "tags", [pick], (story, idea) =>
    promoteToTag(story, idea(story.ideas)),
  ),
  edit(
    "recolour",
    null,
    [fc.constantFrom("scenes", "chapters", "ideas"), pick, pick, fc.option(anyColor)],
    (story, part, one, other, color) => {
      const things = part === "chapters" ? allChapters(story) : story[part];
      return recolor(story, part, [one(things), other(things)], color);
    },
  ),
  edit(
    "add one of the six stamps",
    "tags",
    [fc.constantFrom(...STAMPS)],
    (story, kind) => withStampTag(story, kind).story,
  ),
  edit("click with a stamp", null, [pick, pick, words], (story, scene, tag, own) =>
    clickStamp(story, [scene(story.scenes)], tag(stampTags(story)), own),
  ),
  edit(
    "stamp scenes",
    null,
    [pick, pick, pick, words, fc.boolean()],
    (story, one, other, tag, own, isNew) => {
      const ids = [one(story.scenes), other(story.scenes)];
      return (isNew ? putStamp : addStamp)(story, ids, tag(stampTags(story)), own);
    },
  ),
  edit("remove a stamp", null, [pick, pick], (story, scene, tag) =>
    removeStamp(story, [scene(story.scenes)], tag(stampTags(story))),
  ),
  edit("clear the stamps", null, [], clearStamps),
  edit("add an idea to a scene", null, [pick, pick], (story, idea, scene) =>
    addIdeaToScene(story, idea(story.ideas), scene(story.scenes)),
  ),
  edit("choose the picture of a scene", null, [pick, pick], (story, scene, picture) => {
    const id = scene(story.scenes);
    return chooseScenePicture(story, id, picture(picturesOf(story, id)));
  }),
  edit("name a picture", null, [pick, fc.string()], (story, picture, name) =>
    namePicture(story, picture(story.pictures), name),
  ),
  edit("remove a picture", null, [pick], (story, picture) =>
    removePicture(story, picture(story.pictures)),
  ),
  edit(
    "add a picture",
    null,
    [
      fc.constantFrom("scenes", "chapters", "tags", "ideas"),
      pick,
      fc.string(),
      fc.string(),
      fc.string(),
      anyImage,
    ],
    (story, part, thing, name, source, shows, image) => {
      const things = part === "chapters" ? allChapters(story) : story[part];
      return addPicture(story, thing(things), { name, source, shows, image });
    },
  ),
);
