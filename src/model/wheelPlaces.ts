import { storyOrder } from "./sceneOrder.ts";
import type { Scene, Story } from "./story.ts";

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
 * The circle of the book in story order. Its placed scenes are equally wide, and a chapter without
 * scenes has a small part between them. If no chapter has any, they share the circle.
 */
export function bookCircle(story: Pick<Story, "chapters" | "scenes">): BookCircle {
  const ofChapter = story.chapters.map(({ id }) => ({
    id,
    scenes: story.scenes.filter(({ chapter }) => chapter === id),
  }));
  const placed = ofChapter.reduce((sum, { scenes }) => sum + scenes.length, 0);
  const empty = ofChapter.filter(({ scenes }) => scenes.length === 0).length;
  const emptyWidth =
    placed === 0 ? 360 / empty : empty === 0 ? 0 : Math.min(EMPTY, MOST_EMPTY / empty);
  const width = placed === 0 ? 0 : (360 - empty * emptyWidth) / placed;

  const scenes: Wedge[] = [];
  const chapters: ChapterPart[] = [];
  let before = 0;
  for (const one of ofChapter) {
    const isEmpty = one.scenes.length === 0;
    const start = scenes.length * width + before * emptyWidth;
    chapters.push({
      chapter: one.id,
      start,
      width: isEmpty ? emptyWidth : one.scenes.length * width,
      isEmpty,
    });
    if (isEmpty) before++;
    for (const [i, { id }] of one.scenes.entries()) {
      scenes.push({ scene: id, start: start + i * width, width });
    }
  }
  return { scenes, chapters };
}

/** The circle of one chapter, divided equally among its own scenes. */
export function chapterWedges(
  story: Pick<Story, "chapters" | "scenes">,
  id: string,
): readonly Wedge[] {
  return share(storyOrder(story).filter(({ chapter }) => chapter === id));
}

function share(scenes: readonly Scene[]): readonly Wedge[] {
  const width = 360 / scenes.length;
  return scenes.map(({ id }, i) => ({ scene: id, start: (i * 360) / scenes.length, width }));
}

const SLOT = 14;
/** The slots leave a part of the track free, so that its start and end can be told apart. */
const TRACK = 340;

/** Where unplaced scenes wait on the outer track, one after the other from the top. */
export function slots(story: Pick<Story, "chapters" | "scenes">): readonly Wedge[] {
  const unplaced = storyOrder(story).filter(({ chapter }) => chapter === null);
  const width = Math.min(SLOT, TRACK / unplaced.length);
  return unplaced.map(({ id }, i) => ({ scene: id, start: i * width, width }));
}
