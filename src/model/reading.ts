import { isChapterShown } from "./chapters.ts";
import { countWords } from "./richText.ts";
import type { Chapter, RichText, Scene, Story } from "./story.ts";

export interface ReadScene {
  readonly scene: Scene;
  /** The main text, or else the précis. */
  readonly words: RichText;
  readonly isPrecis: boolean;
}

interface ReadChapter {
  readonly chapter: Chapter;
  readonly scenes: readonly ReadScene[];
}

export interface Reading {
  /** Only chapters and scenes with something to read. */
  readonly chapters: readonly ReadChapter[];
  /** How many words the main texts have. A précis isn't counted. */
  readonly words: number;
}

/** The story as a book has it: the placed scenes of the chosen chapters, one after another. */
export function readingOf(story: Story, chosenChapters: readonly string[]): Reading {
  let total = 0;
  const chapters = story.chapters
    .filter(({ id }) => isChapterShown(chosenChapters, id))
    .map((chapter) => ({
      chapter,
      scenes: story.scenes.flatMap((scene): ReadScene[] => {
        if (scene.chapter !== chapter.id) return [];
        const count = countWords(scene.text);
        total += count;
        if (count > 0) return [{ scene, words: scene.text, isPrecis: false }];
        return countWords(scene.precis) > 0 ? [{ scene, words: scene.precis, isPrecis: true }] : [];
      }),
    }))
    .filter(({ scenes }) => scenes.length > 0);
  return { chapters, words: total };
}
