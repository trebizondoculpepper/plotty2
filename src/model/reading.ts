import { isChapterShown } from "./chapters.ts";
import { countWords } from "./richText.ts";
import type { Chapter, Scene, Story, TagLink } from "./story.ts";

export interface ReadScene {
  readonly scene: Scene;
  readonly hasPrecis: boolean;
  /** What the tag that is followed does in it. */
  readonly link: TagLink | null;
}

interface ReadChapter {
  readonly chapter: Chapter;
  readonly scenes: readonly ReadScene[];
}

export interface Reading {
  readonly chapters: readonly ReadChapter[];
  /** How many words the main texts have. A précis isn't counted. */
  readonly words: number;
}

/**
 * The story as a book has it: the placed scenes of the chosen chapters, one after another, also
 * those that aren't written yet. With a tag, only the scenes that have it, and their chapters.
 */
export function readingOf(
  story: Story,
  chosenChapters: readonly string[],
  followed: string | null = null,
): Reading {
  let total = 0;
  const chapters = story.chapters
    .filter(({ id }) => isChapterShown(chosenChapters, id))
    .map((chapter) => ({
      chapter,
      scenes: story.scenes.flatMap((scene): ReadScene[] => {
        if (scene.chapter !== chapter.id) return [];
        const link = scene.tags.find(({ tag }) => tag === followed) ?? null;
        if (followed !== null && !link) return [];
        total += countWords(scene.text);
        return [{ scene, hasPrecis: countWords(scene.precis) > 0, link }];
      }),
    }))
    .filter(({ scenes }) => followed === null || scenes.length > 0);
  return { chapters, words: total };
}
