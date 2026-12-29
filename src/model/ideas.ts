import { FULL, stacked, withoutLast, writeStroke, type Stroke } from "./drawing.ts";
import { freeSpot, type Spot } from "./ideaBoard.ts";
import { withoutHighlight } from "./passages.ts";
import { toRichText } from "./richText.ts";
import {
  addScene,
  editScene,
  freshId,
  replace,
  type Became,
  type Idea,
  type IdeaLink,
  type IdeaType,
  type Scene,
  type Story,
  type StoryEdit,
  type Tag,
} from "./story.ts";
import { addTag, editTag } from "./tags.ts";
import { BUILT_IN } from "./tagTypes.ts";
import { ideaWords, sceneTitle } from "./titles.ts";

/** The most characters that a title or name takes from an idea. */
const LONGEST_NAME = 80;

/** The type of the tag that an idea becomes. The rest have no match, and become Unknown. */
const TAG_TYPES: Readonly<Partial<Record<IdeaType, string>>> = {
  place: BUILT_IN.location,
  person: BUILT_IN.character,
  object: BUILT_IN.object,
  theme: BUILT_IN.theme,
};

type MergeProblem =
  | "missing"
  /** It takes two. */
  | "too few"
  /** None of them has any words. */
  | "blank";

type IdeaWords = Pick<Idea, "text" | "type">;

/** Writes down an idea, on the board. Without a spot it gets the first free one. */
export function addIdea(
  story: Story,
  text: string,
  type: IdeaType = "event",
  spot: Spot = freeSpot(story.ideas),
): StoryEdit<Idea, "blank"> {
  const clean = text.trim();
  if (clean === "") return { ok: false, problem: "blank" };
  const thing: Idea = {
    id: freshId(story),
    text: clean,
    type,
    ...rounded(spot),
    where: "board",
    outcome: "",
    color: null,
    became: [],
    drawing: "",
    about: null,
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

/** Sets ideas aside, or brings them back to the board. What they became stays as it is. */
export function putIdeas(
  story: Story,
  ids: readonly string[],
  where: "board" | "parked",
): StoryEdit<readonly Idea[]> {
  const thing = ids.flatMap((id) => {
    const old = story.ideas.find((idea) => idea.id === id);
    return old ? [{ ...old, where }] : [];
  });
  if (thing.length < ids.length) return { ok: false, problem: "missing" };
  return { ok: true, story: { ...story, ideas: thing.reduce(replace, story.ideas) }, thing };
}

/** Lays cards elsewhere on the board, all in one step. */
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
 * It lies where the first one was, and has its type and colour. Their sketches lie on top of each other, or
 * only the first one's is there when they are too large together. The others stay, as used ones.
 */
export function mergeIdeas(story: Story, ids: readonly string[]): StoryEdit<Idea, MergeProblem> {
  const merged = [...new Set(ids)].map((id) => story.ideas.find((idea) => idea.id === id));
  const ideas = merged.filter((idea) => idea !== undefined);
  if (ideas.length < merged.length) return { ok: false, problem: "missing" };
  if (ideas.length < 2) return { ok: false, problem: "too few" };
  const [first] = ideas;
  const text = ideas.map(ideaWords).join("\n");
  const made = addIdea(story, text, first.type, first);
  if (!made.ok) return { ok: false, problem: "blank" };
  const { color } = first;
  const thing = { ...made.thing, color, drawing: stacked(ideas.map(({ drawing }) => drawing)) };
  const used = ideas.map((idea): Idea => ({ ...idea, where: "used", outcome: "Merged" }));
  const all = [...used, thing].reduce(replace, made.story.ideas);
  const links = [...story.links, ...linksForMerged(story, ids, thing.id)];
  return { ok: true, story: { ...made.story, ideas: all, links }, thing };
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
  const scene = story.scenes.find((each) => each.id === thing.about?.scene);
  const scenes = scene ? replace(story.scenes, withoutHighlight(scene, id)) : story.scenes;
  const ideas = story.ideas.filter((each) => each !== thing);
  const links = story.links.some(({ between }) => between.includes(id))
    ? story.links.filter(({ between }) => !between.includes(id))
    : story.links;
  return { ok: true, story: { ...story, scenes, ideas, links }, thing };
}

/** Makes an unplaced scene from an idea, and keeps the two linked. */
export function promoteToScene(story: Story, id: string): StoryEdit<Scene> {
  const idea = story.ideas.find((each) => each.id === id);
  if (!idea) return { ok: false, problem: "missing" };
  const { name: title, rest: precis } = split(ideaWords(idea));
  const made = addScene(story, null, { title, precis });
  if (!made.ok) return made;
  return used(made, idea, { kind: "scene", id: made.thing.id }, `New scene: ${title}`);
}

/**
 * Makes a tag from an idea, and keeps the two linked. A tag that has the name already is linked
 * instead, and stays as it is.
 */
export function promoteToTag(story: Story, id: string): StoryEdit<Tag> {
  const idea = story.ideas.find((each) => each.id === id);
  if (!idea) return { ok: false, problem: "missing" };
  const { name, rest: description } = split(ideaWords(idea));
  // By its id, so that a type that was renamed still matches, and a new one with an old name
  // doesn't.
  const match = story.tagTypes.find((type) => type.id === TAG_TYPES[idea.type]);
  const made = addTag(story, name, match?.id);
  if (!made.ok) return { ok: false, problem: "missing" };
  const link: Became = { kind: "tag", id: made.thing.id };
  if (made.story === story) return used(made, idea, link, `Linked to the tag: ${made.thing.name}`);
  const full = editTag(made.story, made.thing.id, { description });
  if (!full.ok) return { ok: false, problem: "missing" };
  return used(full, idea, link, `New tag: ${name}`);
}

/** Adds the words of an idea to the end of a scene's précis, and links the two. */
export function addIdeaToScene(story: Story, id: string, sceneId: string): StoryEdit<Scene> {
  const idea = story.ideas.find((each) => each.id === id);
  const scene = story.scenes.find((each) => each.id === sceneId);
  if (!idea || !scene) return { ok: false, problem: "missing" };
  const edit = editScene(story, sceneId, { precis: scene.precis + toRichText(ideaWords(idea)) });
  if (!edit.ok) return edit;
  return used(edit, idea, { kind: "scene", id: sceneId }, `Added to ${sceneTitle(scene)}`);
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

function used<Thing>(
  { story, thing }: { readonly story: Story; readonly thing: Thing },
  idea: Idea,
  link: Became,
  outcome: string,
): StoryEdit<Thing> {
  const others = idea.became.filter(({ kind, id }) => kind !== link.kind || id !== link.id);
  const now: Idea = { ...idea, where: "used", outcome, became: [...others, link] };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, now) }, thing };
}

/** The name that an idea gives, and all of its words when the name doesn't hold them. */
function split(text: string): { readonly name: string; readonly rest: string } {
  const clean = text.trim();
  const [line] = clean.split(/[\r\n]/, 1);
  // Characters as a reader counts them.
  const characters = [...new Intl.Segmenter("en").segment(line)].map(({ segment }) => segment);
  const name = characters.slice(0, LONGEST_NAME).join("").trim();
  return { name: name === "" ? "New idea" : name, rest: name === clean ? "" : toRichText(clean) };
}
