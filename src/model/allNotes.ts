import { tagsOfIdea } from "./ideas.ts";
import { notesOn, type PassageNote } from "./passages.ts";
import { toPlainText } from "./richText.ts";
import { storyOrder } from "./sceneOrder.ts";
import type { Color, Idea, Scene, Story, Tag } from "./story.ts";
import { sceneTitle } from "./titles.ts";
import { isIn } from "./words.ts";

/** A note on a passage, with what it is about. */
export interface FoundNote extends PassageNote {
  readonly scene: Scene;
  /** The tags of its idea, by their names. */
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
  /** Only those that are active, or only those that are resolved. null for both. */
  readonly where: Idea["where"] | null;
}

/** The notes on all scenes in story order, also the resolved ones. */
export function allNotes(story: Story): readonly FoundNote[] {
  const about = new Set(story.ideas.flatMap(({ passages }) => passages.map(({ scene }) => scene)));
  return storyOrder(story)
    .filter(({ id }) => about.has(id))
    .flatMap((scene) =>
      notesOn(story, scene, "all").map((note) => {
        const own = tagsOfIdea(note.idea);
        const tags = story.tags.filter(({ id }) => own.includes(id));
        return { ...note, scene, tags: tags.toSorted(byName) };
      }),
    );
}

/** Those that an author looks for. By tag, notes without one are last. */
export function searchNotes(
  notes: readonly FoundNote[],
  { words, chapter, tags, color, order, where }: NoteSearch,
): readonly FoundNote[] {
  const found = notes.filter(
    (note) =>
      (where === null || note.idea.where === where) &&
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

function wordsOf({ idea, passage, scene, tags }: FoundNote): readonly string[] {
  return [
    toPlainText(idea.text),
    passage.words,
    sceneTitle(scene),
    ...tags.map(({ name }) => name),
  ];
}

function byName(a: Tag, b: Tag): number {
  return a.name.localeCompare(b.name);
}
