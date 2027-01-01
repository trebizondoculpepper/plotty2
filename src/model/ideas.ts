import { FULL, stacked, withoutLast, writeStroke, type Stroke } from "./drawing.ts";
import { freeSpot, isPlaced, spotAgain, type Spot } from "./ideaBoard.ts";
import { allChapters } from "./placement.ts";
import { withoutHighlight } from "./passages.ts";
import { fromLines } from "./richText.ts";
import {
  picturesWithout,
  addScene,
  editScene,
  freshId,
  replace,
  withoutBelonging,
  unlinked,
  type Became,
  type Belonging,
  type Idea,
  type IdeaLink,
  type Color,
  type IdeaType,
  type RichText,
  type Scene,
  type Story,
  type StoryEdit,
  type Tag,
  WHOLE_BOOK,
} from "./story.ts";
import { addTag, editTag } from "./tags.ts";
import { tagType } from "./tagTypes.ts";
import { ideaText, ideaWords } from "./titles.ts";

/** The most characters that a title or name takes from an idea. */
const LONGEST_NAME = 80;

type MergeProblem =
  | "missing"
  /** It takes two. */
  | "too few"
  /** None of them has any words. */
  | "blank";

type IdeaWords = Pick<Idea, "text" | "type">;

/** The colour that shows: its own, or that of its type. */
export function ideaColor({ type, color }: Pick<Idea, "type" | "color">): Color {
  return color ?? tagType(type).color;
}

/** Writes down an idea, from plain text. When no spot is given it gets the first free one, and with null it has none. */
export function addIdea(
  story: Story,
  text: string,
  type: IdeaType = "event",
  spot: Spot | null = freeSpot(story.ideas.filter(isPlaced)),
): StoryEdit<Idea, "blank"> {
  return addFormattedIdea(story, fromLines(text.trim()), type, spot);
}

function addFormattedIdea(
  story: Story,
  text: RichText,
  type: IdeaType,
  spot: Spot | null,
): StoryEdit<Idea, "blank"> {
  if (text === "") return { ok: false, problem: "blank" };
  const thing: Idea = {
    id: freshId(story),
    text,
    type,
    ...(spot ? rounded(spot) : { x: null, y: null }),
    where: "board",
    reason: "",
    color: null,
    tags: [],
    became: [],
    belongsTo: [],
    drawing: "",
    passages: [],
  };
  return { ok: true, story: { ...story, ideas: [...story.ideas, thing] }, thing };
}

/** Changes the words or the type of an idea. What it became stays as it is. */
export function editIdea(story: Story, id: string, words: Partial<IdeaWords>): StoryEdit<Idea> {
  return withIdea(story, id, (old) => {
    const { text = old.text, type = old.type } = words;
    return { ...old, text, type };
  });
}

/** Draws one more stroke on an idea, unless its sketch would be too large. */
export function addStroke(
  story: Story,
  id: string,
  stroke: Stroke,
): StoryEdit<Idea, "missing" | "full"> {
  const old = story.ideas.find((idea) => idea.id === id);
  if (!old) return { ok: false, problem: "missing" };
  const drawing = [...(old.drawing === "" ? [] : [old.drawing]), writeStroke(stroke)].join("/");
  if (drawing.length > FULL) return { ok: false, problem: "full" };
  return withIdea(story, id, (idea) => ({ ...idea, drawing }));
}

/** Takes the last stroke of a sketch away, or all of them. The words stay. */
export function eraseStrokes(story: Story, id: string, which: "last" | "all"): StoryEdit<Idea> {
  return withIdea(story, id, (idea) =>
    idea.drawing === ""
      ? idea
      : { ...idea, drawing: which === "all" ? "" : withoutLast(idea.drawing) },
  );
}

/**
 * Takes ideas off the board that the author has dealt with. Everything about them stays, also their
 * links and the highlight of a passage, which only show again once they are reopened.
 */
export function resolveIdeas(story: Story, ids: readonly string[]): StoryEdit<readonly Idea[]> {
  const old = ids.flatMap((id) => activeIdea(story, id) ?? []);
  if (old.length < ids.length) return { ok: false, problem: "missing" };
  const thing = old.map((idea): Idea => ({ ...idea, where: "retired" }));
  return { ok: true, story: { ...story, ideas: thing.reduce(replace, story.ideas) }, thing };
}

/**
 * Takes the originals of a merged idea off the board. Their contents stay, with the words of
 * its passages. All that joined them to anything is the new idea's.
 */
function withoutOriginals(story: Story, old: readonly Idea[]): Story {
  const thing = old.map((idea): Idea => ({
    ...idea,
    text: wordsWithPassages(idea),
    where: "retired",
    reason: "Merged",
    tags: [],
    became: [],
    belongsTo: [],
    passages: [],
  }));
  const ids = old.map(({ id }) => id);
  const isGone = (id: string) => ids.includes(id);
  return {
    ...story,
    scenes: old.reduce(withoutNote, story.scenes),
    ideas: thing.reduce(replace, story.ideas),
    links: story.links.filter(({ between }) => !between.some(isGone)),
  };
}

/** Brings a resolved idea back to its place and to its passage, with all its links. */
export function reopenIdea(story: Story, id: string): StoryEdit<Idea> {
  const others = activeIdeas(story)
    .filter(isPlaced)
    .filter((idea) => idea.id !== id);
  return withIdea(story, id, (old) =>
    old.where === "retired"
      ? {
          ...old,
          ...(isPlaced(old) ? rounded(spotAgain(old, others)) : {}),
          where: "board",
          reason: "",
        }
      : old,
  );
}

/** Whether an idea is linked to anything in the story besides other ideas. */
export function isUsed({ belongsTo, tags, became, passages }: Idea): boolean {
  return belongsTo.length > 0 || tags.length > 0 || became.length > 0 || passages.length > 0;
}

/**
 * Links an idea directly to a scene, a chapter or the whole book, which adds no words there. When
 * they are linked already, nothing changes. Its card stays where it is.
 */
export function linkToStory(story: Story, id: string, link: Belonging): StoryEdit<Idea> {
  const things = { scene: story.scenes, chapter: allChapters(story), book: [WHOLE_BOOK] }[
    link.kind
  ];
  if (!activeIdea(story, id) || !things.some((thing) => thing.id === link.id)) {
    return { ok: false, problem: "missing" };
  }
  return withIdea(story, id, (old) =>
    old.belongsTo.some((each) => each.id === link.id)
      ? old
      : { ...old, belongsTo: [...old.belongsTo, { kind: link.kind, id: link.id }] },
  );
}

/** What the author can write a note on, besides the words of a scene. */
export type NoteTarget = Belonging | { readonly kind: "tag"; readonly id: string };

/**
 * Writes down a note on a scene, a chapter, the book or a tag: an idea without a place, which is
 * linked to it, or has the tag.
 */
export function addNoteOn(
  story: Story,
  words: RichText,
  target: NoteTarget,
): StoryEdit<Idea, "blank" | "missing"> {
  const edit = addFormattedIdea(story, words, "event", null);
  if (!edit.ok) return edit;
  const { id } = edit.thing;
  return target.kind === "tag"
    ? tagIdea(edit.story, id, target.id)
    : linkToStory(edit.story, id, target);
}

/** Writes down how several scenes and chapters are connected: an idea without a place, which is linked to all of them. */
export function relateParts(
  story: Story,
  words: RichText,
  type: IdeaType,
  links: readonly Belonging[],
): StoryEdit<Idea, "blank" | "missing" | "too few"> {
  const edit = addFormattedIdea(story, words, type, null);
  if (!edit.ok) return edit;
  const { id } = edit.thing;
  let last = edit;
  for (const link of links) {
    const next = linkToStory(last.story, id, link);
    if (!next.ok) return next;
    last = next;
  }
  return last.thing.belongsTo.length < 2 ? { ok: false, problem: "too few" } : last;
}

/** Ends a direct link of an idea to a scene, a chapter or the book. Both stay, with all other links. */
export function endBelonging(story: Story, id: string, thing: string): StoryEdit<Idea> {
  return withIdea(story, id, (old) => withoutBelonging([old], [thing])[0]);
}

/** All tags of an idea, by their ids: those that the author gave it, and then those that it became. */
export function tagsOfIdea({ tags, became }: Idea): readonly string[] {
  return [...tags, ...became.flatMap(({ kind, id }) => (kind === "tag" ? [id] : []))];
}

/** Gives an idea a tag that the story has. It isn't promoted by that. */
export function tagIdea(story: Story, id: string, tag: string): StoryEdit<Idea> {
  if (!activeIdea(story, id) || !story.tags.some((each) => each.id === tag)) {
    return { ok: false, problem: "missing" };
  }
  return withIdea(story, id, (old) =>
    tagsOfIdea(old).includes(tag) ? old : { ...old, tags: [...old.tags, tag] },
  );
}

/** Ends the link between an idea and a tag or a scene, however it was made. Both stay. */
export function unlinkFromStory(story: Story, id: string, { kind, id: thing }: Became) {
  return withIdea(story, id, (old) => unlinked([old], kind, thing)[0]);
}

/** Lays cards elsewhere on the board, all in one step. Those without a place get one. */
export function moveIdeas(
  story: Story,
  spots: readonly (Spot & { readonly id: string })[],
): StoryEdit<readonly Idea[]> {
  const thing = spots.flatMap(({ id, x, y }) => {
    const old = story.ideas.find((idea) => idea.id === id);
    return old ? [{ ...old, ...rounded({ x, y }) }] : [];
  });
  if (thing.length < spots.length) return { ok: false, problem: "missing" };
  const moved = thing.filter((now) => {
    const old = story.ideas.find(({ id }) => id === now.id);
    return old?.x !== now.x || old.y !== now.y;
  });
  if (moved.length === 0) return { ok: true, story, thing };
  return { ok: true, story: { ...story, ideas: moved.reduce(replace, story.ideas) }, thing };
}

/** Puts an idea in the place that another one has in the story's list. Its card stays. */
export function orderIdea(story: Story, id: string, otherId: string): StoryEdit<Idea> {
  const from = story.ideas.findIndex((idea) => idea.id === id);
  const to = story.ideas.findIndex((idea) => idea.id === otherId);
  if (from < 0 || to < 0) return { ok: false, problem: "missing" };
  const thing = story.ideas[from];
  if (from === to) return { ok: true, story, thing };
  const ideas = story.ideas.toSpliced(from, 1).toSpliced(to, 0, thing);
  return { ok: true, story: { ...story, ideas }, thing };
}

/**
 * Makes one new idea of several, with the words of each on lines of their own, in the given order.
 * It has the type and colour of the first one, and lies where the first one with a place was. Their sketches lie on top of each other, or
 * only the first one's is there when they are too large together. It gets their links and tags,
 * what they became and what they belong to. The others are resolved, without any of that.
 */
export function mergeIdeas(story: Story, ids: readonly string[]): StoryEdit<Idea, MergeProblem> {
  const merged = [...new Set(ids)].map((id) => activeIdea(story, id));
  const ideas = merged.filter((idea) => idea !== undefined);
  if (ideas.length < merged.length) return { ok: false, problem: "missing" };
  if (ideas.length < 2) return { ok: false, problem: "too few" };
  const [first] = ideas;
  const text = ideas.map(ideaText).join("");
  const made = addFormattedIdea(story, text, first.type, ideas.find(isPlaced) ?? null);
  if (!made.ok) return { ok: false, problem: "blank" };
  const { color } = first;
  const drawing = stacked(ideas.map((idea) => idea.drawing));
  const became = eachOnce(ideas.flatMap((idea) => idea.became));
  const belongsTo = eachOnce(ideas.flatMap((idea) => idea.belongsTo));
  const tags = [...new Set(ideas.flatMap((idea) => idea.tags))].filter(
    (tag) => !became.some((link) => link.id === tag),
  );
  const thing: Idea = { ...made.thing, color, drawing, tags, became, belongsTo };
  const all = replace(made.story.ideas, thing);
  const links = [...story.links, ...linksForMerged(story, ids, thing.id)];
  return { ok: true, story: withoutOriginals({ ...made.story, ideas: all, links }, ideas), thing };
}

/** The links of several ideas, with each thing once. */
function eachOnce<Link extends { readonly id: string }>(links: readonly Link[]): readonly Link[] {
  return [...new Map(links.map((link) => [link.id, link])).values()];
}

/** The links that a merged idea gets: those of the ideas in it to any others. */
function linksForMerged(story: Story, ids: readonly string[], merged: string): IdeaLink[] {
  const links = new Map<string, IdeaLink>();
  for (const { between, label } of story.links) {
    const others = between.filter((id) => !ids.includes(id));
    if (others.length !== 1) continue;
    const [other] = others;
    // When several were linked to the same one, the first words count.
    links.set(other, { between: [merged, other], label: links.get(other)?.label || label });
  }
  return [...links.values()];
}

/** Deletes an idea, its links, and the highlight of its passage. The words there and what it became stay. */
export function deleteIdea(story: Story, id: string): StoryEdit<Idea> {
  const thing = story.ideas.find((idea) => idea.id === id);
  if (!thing) return { ok: false, problem: "missing" };
  const scenes = withoutNote(story.scenes, thing);
  const ideas = story.ideas.filter((each) => each !== thing);
  const links = story.links.some(({ between }) => between.includes(id))
    ? story.links.filter(({ between }) => !between.includes(id))
    : story.links;
  const pictures = picturesWithout(story, [id]);
  return { ok: true, story: { ...story, scenes, ideas, links, pictures }, thing };
}

/** Makes an unplaced scene from an idea, and keeps the two linked. */
export function promoteToScene(story: Story, id: string): StoryEdit<Scene> {
  const idea = activeIdea(story, id);
  if (!idea) return { ok: false, problem: "missing" };
  const { name: title, rest: precis } = split(idea);
  const made = addScene(story, null, { title, precis });
  if (!made.ok) return made;
  return linked(made, idea, { kind: "scene", id: made.thing.id });
}

/**
 * Makes a tag of the same type from an idea, and keeps the two linked. A tag that has the name already
 * is linked instead, and stays as it is.
 */
export function promoteToTag(story: Story, id: string): StoryEdit<Tag> {
  const idea = activeIdea(story, id);
  if (!idea) return { ok: false, problem: "missing" };
  const { name, rest: description } = split(idea);
  const made = addTag(story, name, idea.type);
  if (!made.ok) return { ok: false, problem: "missing" };
  const link: Became = { kind: "tag", id: made.thing.id };
  if (made.story === story) return linked(made, idea, link);
  const full = editTag(made.story, made.thing.id, { description });
  if (!full.ok) return { ok: false, problem: "missing" };
  return linked(full, idea, link);
}

/** Adds the words of an idea to the end of a scene's précis, and links the two. */
export function addIdeaToScene(story: Story, id: string, sceneId: string): StoryEdit<Scene> {
  const idea = activeIdea(story, id);
  const scene = story.scenes.find((each) => each.id === sceneId);
  if (!idea || !scene) return { ok: false, problem: "missing" };
  const edit = editScene(story, sceneId, { precis: scene.precis + ideaText(idea) });
  if (!edit.ok) return edit;
  return linked(edit, idea, { kind: "scene", id: sceneId });
}

/** Does the same with several ideas, one after another, as a single change. */
export function eachIdea<Thing>(
  story: Story,
  ids: readonly string[],
  edit: (story: Story, id: string) => StoryEdit<Thing>,
): StoryEdit<readonly Thing[]> {
  let now = story;
  const things: Thing[] = [];
  for (const id of ids) {
    const done = edit(now, id);
    if (!done.ok) return done;
    now = done.story;
    things.push(done.thing);
  }
  return { ok: true, story: now, thing: things };
}

/** An idea that isn't resolved. */
export function activeIdea(story: Story, id: string): Idea | undefined {
  return activeIdeas(story).find((idea) => idea.id === id);
}

/** The ideas that aren't resolved. */
export function activeIdeas({ ideas }: Pick<Story, "ideas">): readonly Idea[] {
  return ideas.filter(({ where }) => where === "board");
}

/** How many ideas that aren't resolved are linked directly to each scene and chapter, by its id. */
export function countLinks(ideas: Story["ideas"]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const { id } of activeIdeas({ ideas }).flatMap(({ belongsTo }) => belongsTo))
    counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/** The scenes without the highlights of an idea. */
function withoutNote(scenes: readonly Scene[], { passages }: Idea): readonly Scene[] {
  return passages.reduce((left, { id, scene: own }) => {
    const scene = left.find((each) => each.id === own);
    return scene ? replace(left, withoutHighlight(scene, id)) : left;
  }, scenes);
}

/** The words of an idea, and those of the passages that it is a note on. */
export function wordsWithPassages(idea: Idea): RichText {
  const [first, ...others] = idea.passages.map(({ words }) => `“${words}”`);
  // Without words of its own it is called by the first.
  const rest = idea.text === "" || !first ? others : [first, ...others];
  return ideaText(idea) + fromLines(rest.join("\n"));
}

function rounded({ x, y }: Spot): Spot {
  // Adding 0 turns -0 into 0.
  return { x: Math.round(x) + 0, y: Math.round(y) + 0 };
}

function withIdea(story: Story, id: string, edit: (old: Idea) => Idea): StoryEdit<Idea> {
  const old = story.ideas.find((idea) => idea.id === id);
  if (!old) return { ok: false, problem: "missing" };
  const thing = edit(old);
  if (thing === old) return { ok: true, story, thing };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, thing) }, thing };
}

function linked<Thing>(
  { story, thing }: { readonly story: Story; readonly thing: Thing },
  idea: Idea,
  link: Became,
): StoryEdit<Thing> {
  const [apart] = unlinked([idea], link.kind, link.id);
  const now: Idea = { ...apart, became: [...apart.became, link] };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, now) }, thing };
}

/** The name that an idea gives, and all of its words when the name doesn't hold them. */
function split(idea: Idea): { readonly name: string; readonly rest: RichText } {
  const words = ideaWords(idea).trim();
  const [line] = words.split(/[\r\n]/, 1);
  // Characters as a reader counts them.
  const characters = [...new Intl.Segmenter("en").segment(line)].map(({ segment }) => segment);
  const name = characters.slice(0, LONGEST_NAME).join("").trim();
  return { name: name === "" ? "New idea" : name, rest: name === words ? "" : ideaText(idea) };
}
