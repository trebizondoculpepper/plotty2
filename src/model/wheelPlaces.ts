import { unplacedMiddles, storyOrder } from "./sceneOrder.ts";
import { shareOut, type SceneSize } from "./sceneSizes.ts";
import type { Story } from "./story.ts";
import { toAngle, widthsOf } from "./track.ts";

/** The part of the ring or of the outer track that a scene takes, in degrees clockwise from the top. */
export interface Wedge {
  readonly scene: string;
  readonly start: number;
  readonly width: number;
}

/** The part of the circle that a chapter takes. */
export interface ChapterPart {
  readonly chapter: string;
  readonly start: number;
  readonly width: number;
  /** It has no scenes, and a part of its own only so that they can be put there. */
  readonly isEmpty: boolean;
}

export interface BookCircle {
  readonly scenes: readonly Wedge[];
  /** All chapters in their order, each as wide as its scenes together. */
  readonly chapters: readonly ChapterPart[];
}

/** How wide a chapter without scenes is. */
const EMPTY = 12;
/** What all of those take together at most, while there are scenes. */
const MOST_EMPTY = 90;

/**
 * The circle of the book in story order. Its placed scenes share it by their size, and a chapter
 * without scenes has a small part between them. If no chapter has any, they share the circle.
 */
export function bookCircle(
  story: Pick<Story, "chapters" | "scenes">,
  size: SceneSize = "equal",
): BookCircle {
  const ofChapter = story.chapters.map(({ id }) => ({
    id,
    scenes: story.scenes.filter(({ chapter }) => chapter === id),
  }));
  const placed = ofChapter.flatMap(({ scenes }) => scenes);
  const empty = ofChapter.filter(({ scenes }) => scenes.length === 0).length;
  const emptyWidth =
    placed.length === 0 ? 360 / empty : empty === 0 ? 0 : Math.min(EMPTY, MOST_EMPTY / empty);
  const widths = shareOut(placed, size, 360 - empty * emptyWidth);

  const scenes: Wedge[] = [];
  const chapters: ChapterPart[] = [];
  let end = 0;
  for (const one of ofChapter) {
    const isEmpty = one.scenes.length === 0;
    const start = end;
    for (const { id } of one.scenes) {
      const width = widths[scenes.length];
      scenes.push({ scene: id, start: end, width });
      end += width;
    }
    if (isEmpty) end += emptyWidth;
    chapters.push({ chapter: one.id, start, width: end - start, isEmpty });
  }
  return { scenes, chapters };
}

/** The circle of one chapter, which only its own scenes share. */
export function chapterWedges(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
  id: string,
  size: SceneSize = "equal",
): readonly Wedge[] {
  const scenes = storyOrder(story).filter(({ chapter }) => chapter === id);
  const widths = shareOut(scenes, size, 360);
  let end = 0;
  return scenes.map(({ id: scene }, i) => {
    const start = end;
    end += widths[i];
    return { scene, start, width: widths[i] };
  });
}

/**
 * Where unplaced scenes wait on the outer track, clockwise from the start of the story. Each stands
 * where the author put it, or else one after the other from the top.
 */
export function slots(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): readonly Wedge[] {
  const middles = unplacedMiddles(story);
  const widths = widthsOf(middles);
  return [...middles]
    .map(([scene, middle]) => ({ scene, middle, width: widths.get(scene) ?? 0 }))
    .sort((a, b) => a.middle - b.middle)
    .map(({ scene, middle, width }) => ({ scene, start: toAngle(middle - width / 2), width }));
}
