import type { Chapter, Story } from "./story.ts";

export interface ChapterSize {
  readonly chapter: Chapter;
  readonly scenes: number;
  /** Whether no other chapter has more scenes. Several can be the largest. */
  readonly isLargest: boolean;
}

/**
 * The number of scenes in every chapter, in story order. None is the largest while there is
 * nothing to compare.
 */
export function chapterSizes({ chapters, scenes }: Story): readonly ChapterSize[] {
  const many = new Map<string | null, number>();
  for (const { chapter } of scenes) many.set(chapter, (many.get(chapter) ?? 0) + 1);
  const sizes = chapters.map((chapter) => ({ chapter, scenes: many.get(chapter.id) ?? 0 }));
  const most = Math.max(0, ...sizes.map((each) => each.scenes));
  return sizes.map((each) => ({
    ...each,
    isLargest: sizes.length > 1 && most > 0 && each.scenes === most,
  }));
}
