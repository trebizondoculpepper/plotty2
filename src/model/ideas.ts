import { toRichText } from "./richText.ts";
import {
  addScene,
  editScene,
  freshId,
  replace,
  type Became,
  type Idea,
  type IdeaType,
  type Scene,
  type Story,
  type StoryEdit,
  type Tag,
} from "./story.ts";
import { addTag, editTag } from "./tags.ts";
import { BUILT_IN } from "./tagTypes.ts";

/** The most characters that a title or name takes from an idea. */
const LONGEST_NAME = 80;

/** The type of the tag that an idea becomes. The rest have no match, and become Unknown. */
const TAG_TYPES: Readonly<Partial<Record<IdeaType, string>>> = {
  person: BUILT_IN.character,
  object: BUILT_IN.object,
  theme: BUILT_IN.theme,
};

type IdeaWords = Pick<Idea, "text" | "type">;

/** Writes down an idea, on the board. */
export function addIdea(
  story: Story,
  text: string,
  type: IdeaType = "event",
): StoryEdit<Idea, "blank"> {
  const clean = text.trim();
  if (clean === "") return { ok: false, problem: "blank" };
  const thing: Idea = {
    id: freshId(story),
    text: clean,
    type,
    where: "board",
    outcome: "",
    became: [],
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

/** Sets an idea aside, or brings it back to the board. What it became stays as it is. */
export function putIdea(story: Story, id: string, where: "board" | "parked"): StoryEdit<Idea> {
  return withIdea(story, id, (old) => ({ ...old, where }));
}

/** Deletes an idea. What it became stays. */
export function deleteIdea(story: Story, id: string): StoryEdit<Idea> {
  const thing = story.ideas.find((idea) => idea.id === id);
  if (!thing) return { ok: false, problem: "missing" };
  return {
    ok: true,
    story: { ...story, ideas: story.ideas.filter((each) => each !== thing) },
    thing,
  };
}

/** Makes an unplaced scene from an idea, and keeps the two linked. */
export function promoteToScene(story: Story, id: string): StoryEdit<Scene> {
  const idea = story.ideas.find((each) => each.id === id);
  if (!idea) return { ok: false, problem: "missing" };
  const { name: title, rest: precis } = split(idea.text);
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
  const { name, rest: description } = split(idea.text);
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
  const edit = editScene(story, sceneId, { precis: scene.precis + toRichText(idea.text) });
  if (!edit.ok) return edit;
  const title = scene.title.trim() === "" ? "Untitled" : scene.title;
  return used(edit, idea, { kind: "scene", id: sceneId }, `Added to ${title}`);
}

function withIdea(story: Story, id: string, edit: (old: Idea) => Idea): StoryEdit<Idea> {
  const old = story.ideas.find((idea) => idea.id === id);
  if (!old) return { ok: false, problem: "missing" };
  const thing = edit(old);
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
