import { notesOn, type PassageNote } from "./passages.ts";
import { storyOrder } from "./sceneOrder.ts";
import type { Color, Scene, Story, Tag } from "./story.ts";
import { sceneTitle } from "./titles.ts";

/** A note on a passage, with what it is about. */
export interface FoundNote extends PassageNote {
  readonly scene: Scene;
  /** The tags that its idea was made into or added to, by their names. */
  readonly tags: readonly Tag[];
}

export interface NoteSearch {
  /** These words, whatever their capitals, in the note, its passage, the scene's title or a tag. */
  readonly words: string;
  /** Only in this chapter. null for all of them, and the unplaced scenes. */
  readonly chapter: string | null;
  /** Only with one of these tags, by their ids. Empty for any. */
  readonly tags: readonly string[];
  /** Only those whose idea the author gave this colour. null for any. */
  readonly color: Color | null;
  readonly order: "story" | "tag";
}

/** The notes on all scenes, in story order. */
export function allNotes(story: Story): readonly FoundNote[] {
  const about = new Set(story.ideas.map((idea) => idea.about?.scene));
  return storyOrder(story)
    .filter(({ id }) => about.has(id))
    .flatMap((scene) =>
      notesOn(story, scene).map((note) => {
        const links = note.idea.became.filter(({ kind }) => kind === "tag");
        const tags = story.tags.filter(({ id }) => links.some((link) => link.id === id));
        return { ...note, scene, tags: tags.toSorted(byName) };
      }),
    );
}

/** Those that an author looks for. By tag, notes without one are last. */
export function searchNotes(
  notes: readonly FoundNote[],
  { words, chapter, tags, color, order }: NoteSearch,
): readonly FoundNote[] {
  const found = notes.filter(
    (note) =>
      (chapter === null || note.scene.chapter === chapter) &&
      (tags.length === 0 || note.tags.some(({ id }) => tags.includes(id))) &&
      (color === null || note.idea.color === color) &&
      wordsOf(note).some((text) => isIn(text, words)),
  );
  if (order === "story") return found;
  return found.toSorted(({ tags: [a] }, { tags: [b] }) => {
    if (a && b) return byName(a, b);
    return Number(!a) - Number(!b);
  });
}

/** A text in parts, of which every second one is what was looked for. */
export function partsOf(text: string, words: string): readonly string[] {
  const pattern = patternOf(words);
  return pattern ? text.split(pattern) : [text];
}

function wordsOf({ idea, scene, tags }: FoundNote): readonly string[] {
  return [idea.text, idea.about?.passage ?? "", sceneTitle(scene), ...tags.map(({ name }) => name)];
}

function isIn(text: string, words: string): boolean {
  return patternOf(words)?.test(text) ?? true;
}

function patternOf(words: string): RegExp | null {
  const wanted = words.trim().replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
  return wanted === "" ? null : new RegExp(`(${wanted})`, "iu");
}

function byName(a: Tag, b: Tag): number {
  return a.name.localeCompare(b.name);
}
