import { isChapterShown } from "./chapters.ts";
import { countWords } from "./richText.ts";
import type { Chapter, RichText, Scene, Story, TagLink } from "./story.ts";

export interface ReadScene {
  readonly scene: Scene;
  /** The main text, or else the précis. Empty only for a scene of the tag that is followed. */
  readonly words: RichText;
  readonly isPrecis: boolean;
  /** What the tag that is followed does in it. */
  readonly link: TagLink | null;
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

/**
 * The story as a book has it: the placed scenes of the chosen chapters, one after another. With a
 * tag, only the scenes that have it, and also those with nothing to read, so that no step of it is
 * missing.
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
        const count = countWords(scene.text);
        total += count;
        if (count > 0) return [{ scene, words: scene.text, isPrecis: false, link }];
        if (countWords(scene.precis) > 0) {
          return [{ scene, words: scene.precis, isPrecis: true, link }];
        }
        return link ? [{ scene, words: "", isPrecis: false, link }] : [];
      }),
    }))
    .filter(({ scenes }) => scenes.length > 0);
  return { chapters, words: total };
}
