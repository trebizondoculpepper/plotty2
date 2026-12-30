import type { Chapter, Scene, Story } from "./story.ts";

type Chapters = Pick<Story, "chapters" | "unplacedChapters">;

/** Every chapter of the story: those of the book, and then those that wait outside it. */
export function allChapters({ chapters, unplacedChapters }: Chapters): readonly Chapter[] {
  return unplacedChapters.length === 0 ? chapters : [...chapters, ...unplacedChapters];
}

/** Tells the placed scenes from the others. A scene is placed when its chapter is in the book. */
export function placedIn({
  chapters,
}: Pick<Story, "chapters">): (scene: Pick<Scene, "chapter">) => boolean {
  const book = new Set(chapters.map(({ id }) => id));
  return ({ chapter }) => chapter !== null && book.has(chapter);
}

/** Which of the two lists has a chapter. */
export function partOf(story: Chapters, id: string): "chapters" | "unplacedChapters" | null {
  if (story.chapters.some((chapter) => chapter.id === id)) return "chapters";
  return story.unplacedChapters.some((chapter) => chapter.id === id) ? "unplacedChapters" : null;
}
