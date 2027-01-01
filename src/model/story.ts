import type { GuideId } from "./guide.ts";
import { FIRST_HUB, type HubWords } from "./hub.ts";
import { newId } from "./id.ts";
import { allChapters, partOf } from "./placement.ts";
import { ideaText } from "./titles.ts";
import { firstTitle, type StoryKind } from "./storyKind.ts";
import type { Stamp, StampKind } from "./stamps.ts";
import { FIRST_IMPORTANCE, isTarget, type Importance } from "./sceneWeight.ts";
import type { TagTypeId } from "./tagTypes.ts";

/** Text with the formatting that the specification allows, as HTML. */
export type RichText = string;

/** Such as "#d8eed8". */
export type Color = `#${string}`;

export interface Chapter {
  /** Stays the same whatever the author changes. */
  readonly id: string;
  /** Can be empty. titles.ts gives the words to show. */
  readonly title: string;
  readonly color: Color | null;
  readonly notes: RichText;
}

export interface Scene {
  /** Stays the same whatever the author changes. */
  readonly id: string;
  /**
   * The chapter that it is in, which can be an unplaced one. null stands for the shared unplaced
   * chapter, which nobody made: it is there while scenes are in it.
   */
  readonly chapter: string | null;
  readonly title: string;
  readonly prompt: string;
  /** Without one it has a colour by its place. See quarters.ts. */
  readonly color: Color | null;
  /** What happens in the scene. */
  readonly precis: RichText;
  /** The scene as it is written, which is optional. */
  readonly text: RichText;
  readonly notes: RichText;
  /** One link at most for each tag. See tagLinks.ts. */
  readonly tags: readonly TagLink[];
  /** One of each kind at most, in their order. See stamps.ts. */
  readonly stamps: readonly Stamp[];
  /** Neither the tags nor the length of the scene say anything about it. */
  readonly importance: Importance;
  /** How many words the author means the text to have. Zero isn't the same as none. */
  readonly target: number | null;
  /**
   * Where its middle is on the outer track of the wheel, in degrees clockwise from the start of the
   * story. null while it is placed, and in an older story until its unplaced scenes change.
   */
  readonly angle: number | null;
}

/** That a tag is at work in a scene. */
export interface TagLink {
  /** The id of a tag that the story has. */
  readonly tag: string;
  /** How strongly. Zero isn't the same as no link: the tag is in view, but plays no part yet. */
  readonly intensity: number;
  /** What the tag does in the scene, in any words, such as "drawn and fired". Empty without one. */
  readonly role: string;
  /** What the stamp "Text" says on this scene. Only its links have words, and only when there are any. */
  readonly words?: string;
}

/** One general idea that the author follows through the story, such as a person or a theme. */
export interface Tag {
  /** Stays the same whatever the author changes. */
  readonly id: string;
  /** No two tags have the same name. */
  readonly name: string;
  readonly type: TagTypeId;
  /**
   * Which of the six stamps this is, whatever the author calls it now. Only those have it, at most
   * one tag each. Its type says whether it is a stamp.
   */
  readonly stamp?: StampKind;
  /** One symbol, or empty for none. Null while it is that of the type. */
  readonly icon: string | null;
  readonly description: RichText;
  /** Null while it is that of the type. */
  readonly color: Color | null;
  /** Two tags may share one of these. */
  readonly otherNames: readonly string[];
  /** Plain text. */
  readonly notes: string;
}

export type IdeaType = "place" | "person" | "event" | "object" | "theme";

/** Something that an idea was made into or added to. More kinds may follow. */
export interface Became {
  readonly kind: "scene" | "tag";
  /** The id of a scene or tag that the story has. */
  readonly id: string;
}

/** A scene, a chapter or the whole book, which an idea belongs to. */
export interface Belonging {
  readonly kind: "scene" | "chapter" | "book";
  /** The id of a scene or chapter that the story has. That of the book is empty, as no other is. */
  readonly id: string;
}

export const WHOLE_BOOK: Belonging = { kind: "book", id: "" };

/** A passage that an idea is a note on. */
export interface NotedPassage {
  /** The highlight in the scene has it too. That of the first one is the id of the idea. */
  readonly id: string;
  /** The id of a scene that the story has. */
  readonly scene: string;
  /** Its words as they were when it was linked. */
  readonly words: string;
  /** Only for a source: its words when the author last checked them. */
  readonly checked?: string;
}

/** Anything that the author writes down before it has a place in the story. */
export interface Idea {
  /** Stays the same whatever the author changes. */
  readonly id: string;
  /** What its cards and names show of it is plain, see `ideaWords`. */
  readonly text: RichText;
  readonly type: IdeaType;
  /** Where its card lies on the board, in whole pixels. Both are null while it has no place there. */
  readonly x: number | null;
  readonly y: number | null;
  /** On the board or resolved, which files and kept steps of Undo have always called retired. */
  readonly where: "board" | "retired";
  /** Why it is resolved, such as "Merged". Empty when the author did it. */
  readonly reason: string;
  /** Without one it has the colour of its type. */
  readonly color: Color | null;
  /** The tags that the author gave it, by their ids. Those that it became aren't among them. */
  readonly tags: readonly string[];
  /** The scenes and tags that it was made into or added to, in that order, without repeats. */
  readonly became: readonly Became[];
  /**
   * The scenes and chapters that the author linked it to, without repeats. One that belongs to a
   * scene doesn't belong to its chapter by that. What it became says nothing about this.
   */
  readonly belongsTo: readonly Belonging[];
  /** The strokes of its sketch, as text. Empty without one. */
  readonly drawing: string;
  /** Those that it is a note on, in the order in which they were linked. */
  readonly passages: readonly NotedPassage[];
}

/** A line between two ideas. It has no direction. */
export interface IdeaLink {
  /** The ids of two different ideas. No other link has the same two. */
  readonly between: readonly [string, string];
  /** A few words on the line, or none. */
  readonly label: string;
}

/** An illustration of something in the story. It is no sketch, and changes no words. */
export interface Picture {
  /** Stays the same whatever the author changes. */
  readonly id: string;
  /** The id of the scene, chapter, tag or idea that it shows. It goes with that. */
  readonly of: string;
  /** What the author calls it, such as "old, one leg missing", to tell it from the others. */
  readonly name: string;
  /** The description that it was made from, as it was then. Plain text. */
  readonly source: string;
  /** What can be seen in it, in the author's words, for someone who can't see it. Older ones lack it. */
  readonly shows: string;
  /** The image itself, as a data address such as "data:image/webp;base64,UklGR…". */
  readonly image: string;
  /** The author chose it to stand for its scene. One picture of a scene at most, and of nothing else. */
  readonly standsForScene: boolean;
}

export interface Story {
  readonly title: string;
  readonly kind: StoryKind;
  /** What happens in the story as a whole. */
  readonly synopsis: RichText;
  /** Those of the book, in their order. There is always at least one. */
  readonly chapters: readonly Chapter[];
  /** Those that the author keeps outside the book, in their order. See placement.ts. */
  readonly unplacedChapters: readonly Chapter[];
  /** All scenes. Within a chapter, and among those without one, this is their order. */
  readonly scenes: readonly Scene[];
  readonly tags: readonly Tag[];
  readonly ideas: readonly Idea[];
  /** In the order in which they were made. */
  readonly links: readonly IdeaLink[];
  /** In the order in which they were added. */
  readonly pictures: readonly Picture[];
  /** On the whole book. */
  readonly notes: RichText;
  /** Words that an older story can have. The file keeps them, and nothing shows them. */
  readonly hub: HubWords;
  /** What the hub of the wheel shows. null when guidance is off. */
  readonly guide: GuideId | null;
}

/** What the author writes in a chapter or a scene. The rest is changed in other ways. */
export type ChapterWords = Omit<Chapter, "id" | "color">;
export type SceneWords = Omit<
  Scene,
  "id" | "chapter" | "color" | "tags" | "stamps" | "angle" | keyof SceneWeight
>;
export type SceneWeight = Pick<Scene, "importance" | "target">;

/** What a change gives. A refused one changes nothing. "missing" means that the story has no such thing. */
export type StoryEdit<Thing, Problem = "missing"> =
  | { readonly ok: true; readonly story: Story; readonly thing: Thing }
  | { readonly ok: false; readonly problem: Problem };

/** What a scene asks for until the author or a template gives it something better. */
export const FIRST_PROMPT = "What change turns the plot?";

const MISSING = { ok: false, problem: "missing" } as const;

/** A blank story: one chapter and no scenes. */
export function newStory(title = ""): Story {
  return {
    title,
    kind: "novel",
    synopsis: "",
    chapters: [{ id: newId([]), title: firstTitle("novel"), color: null, notes: "" }],
    unplacedChapters: [],
    scenes: [],
    tags: [],
    ideas: [],
    links: [],
    pictures: [],
    notes: "",
    hub: FIRST_HUB,
    guide: null,
  };
}

export function renameStory(story: Story, title: string): Story {
  return { ...story, title };
}

/** Replaces the words on what happens in the story as a whole. */
export function editSynopsis(story: Story, synopsis: RichText): Story {
  return { ...story, synopsis };
}

/** Replaces the notes on the whole book. */
export function editStoryNotes(story: Story, notes: RichText): Story {
  return { ...story, notes };
}

/** Adds a chapter without scenes at the end. */
export function addChapter(
  story: Story,
  { title = "", notes = "" }: Partial<ChapterWords> = {},
  part: "chapters" | "unplacedChapters" = "chapters",
): { readonly story: Story; readonly thing: Chapter } {
  const thing = { id: freshId(story), title, color: null, notes };
  return { story: { ...story, [part]: [...story[part], thing] }, thing };
}

/** Adds a scene after all others: in a chapter, or in the shared unplaced one when that is null. */
export function addScene(
  story: Story,
  chapter: string | null,
  {
    title = "New Card",
    prompt = FIRST_PROMPT,
    precis = "",
    text = "",
    notes = "",
  }: Partial<SceneWords> = {},
): StoryEdit<Scene> {
  if (chapter !== null && !allChapters(story).some(({ id }) => id === chapter)) return MISSING;
  const words = { title, prompt, precis, text, notes };
  const thing = {
    id: freshId(story),
    chapter,
    ...words,
    color: null,
    tags: [],
    stamps: [],
    importance: FIRST_IMPORTANCE,
    target: null,
    angle: null,
  };
  return { ok: true, story: { ...story, scenes: [...story.scenes, thing] }, thing };
}

export function editChapter(
  story: Story,
  id: string,
  words: Partial<ChapterWords>,
): StoryEdit<Chapter> {
  const old = allChapters(story).find((chapter) => chapter.id === id);
  if (!old) return MISSING;
  const { title = old.title, notes = old.notes } = words;
  const thing = { ...old, title, notes };
  return { ok: true, story: withChapter(story, thing), thing };
}

export function editScene(story: Story, id: string, words: Partial<SceneWords>): StoryEdit<Scene> {
  const old = story.scenes.find((scene) => scene.id === id);
  if (!old) return MISSING;
  const {
    title = old.title,
    prompt = old.prompt,
    precis = old.precis,
    text = old.text,
    notes = old.notes,
  } = words;
  const thing = { ...old, title, prompt, precis, text, notes };
  return { ok: true, story: { ...story, scenes: replace(story.scenes, thing) }, thing };
}

/** Changes how much a scene matters, or how long it is meant to be. What is left out stays. */
export function weighScene(
  story: Story,
  id: string,
  weight: Partial<SceneWeight>,
): StoryEdit<Scene, "missing" | "target"> {
  const old = story.scenes.find((scene) => scene.id === id);
  if (!old) return MISSING;
  const { importance = old.importance, target = old.target } = weight;
  if (target !== null && !isTarget(target)) return { ok: false, problem: "target" };
  const thing = { ...old, importance, target };
  return { ok: true, story: { ...story, scenes: replace(story.scenes, thing) }, thing };
}

/** Deletes scenes with everything in them. Their tags, and the ideas that they came from, stay. */
export function deleteScenes(story: Story, ids: readonly string[]): StoryEdit<readonly Scene[]> {
  const chosen = new Set(ids);
  const thing = story.scenes.filter(({ id }) => chosen.has(id));
  if (thing.length < chosen.size) return MISSING;
  const scenes = story.scenes.filter(({ id }) => !chosen.has(id));
  const unlinkedIdeas = ids.reduce((left, id) => unlinked(left, "scene", id), story.ideas);
  const ideas = withoutBelonging(unlinkedIdeas, ids).map((idea) =>
    withoutPassages(idea, ({ scene }) => chosen.has(scene)),
  );
  const pictures = picturesWithout(story, ids);
  return { ok: true, story: { ...story, scenes, ideas, pictures }, thing };
}

/** An idea that is no note on some passages any more. Without words of its own it keeps those of the last. */
export function withoutPassages(idea: Idea, isGone: (passage: NotedPassage) => boolean): Idea {
  const passages = idea.passages.filter((passage) => !isGone(passage));
  if (passages.length === idea.passages.length) return idea;
  return { ...idea, text: passages.length === 0 ? ideaText(idea) : idea.text, passages };
}

/** The pictures that are left when what they show goes. */
export function picturesWithout({ pictures }: Story, ids: readonly string[]): readonly Picture[] {
  const isGone = ({ of }: Picture) => ids.includes(of);
  return pictures.some(isGone) ? pictures.filter((picture) => !isGone(picture)) : pictures;
}

/** The ideas without their links to something that goes. */
export function unlinked(
  ideas: readonly Idea[],
  kind: Became["kind"],
  id: string,
): readonly Idea[] {
  const isIt = (link: Became) => link.kind === kind && link.id === id;
  return ideas.map((idea) => {
    const isTagged = kind === "tag" && idea.tags.includes(id);
    if (!isTagged && !idea.became.some(isIt)) return idea;
    return {
      ...idea,
      tags: isTagged ? idea.tags.filter((tag) => tag !== id) : idea.tags,
      became: idea.became.filter((link) => !isIt(link)),
    };
  });
}

/** The ideas without their direct links to scenes and chapters that go. */
export function withoutBelonging(ideas: readonly Idea[], ids: readonly string[]): readonly Idea[] {
  const isGone = ({ id }: Belonging) => ids.includes(id);
  if (!ideas.some(({ belongsTo }) => belongsTo.some(isGone))) return ideas;
  return ideas.map((idea) =>
    idea.belongsTo.some(isGone)
      ? { ...idea, belongsTo: idea.belongsTo.filter((link) => !isGone(link)) }
      : idea,
  );
}

/** Puts a chapter in the place of the one with its id, in the book or outside it. */
function withChapter(story: Story, chapter: Chapter): Story {
  const part = partOf(story, chapter.id);
  return part ? { ...story, [part]: replace(story[part], chapter) } : story;
}

export function replace<Thing extends { readonly id: string }>(
  things: readonly Thing[],
  thing: Thing,
) {
  return things.map((other) => (other.id === thing.id ? thing : other));
}

/** An id that nothing in the story has, whatever sort of thing it is. */
export function freshId(story: Story): string {
  const { scenes, tags, ideas, pictures } = story;
  return newId(
    [
      ...allChapters(story),
      ...scenes,
      ...tags,
      ...ideas,
      ...ideas.flatMap(({ passages }) => passages),
      ...pictures,
    ].map(({ id }) => id),
  );
}
