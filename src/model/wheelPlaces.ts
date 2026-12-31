import { ringMiddles, storyOrder } from "./sceneOrder.ts";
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

/** The scenes of an unplaced chapter on the outer track, or those without a chapter. */
interface OuterGroup {
  /** null for the scenes without one. */
  readonly chapter: string | null;
  /** It has no scenes, and a place only so that they can be put there. */
  readonly isEmpty: boolean;
  /** A part of the track for each run of its scenes that stand side by side. There is one at least. */
  readonly parts: readonly [Part, ...Part[]];
}

type Part = Pick<Wedge, "start" | "width">;

export interface OuterRing {
  /** Clockwise from the start of the story. */
  readonly scenes: readonly Wedge[];
  /** In the order of the chapters, and the scenes without one last. */
  readonly groups: readonly OuterGroup[];
}

/** Scenes on the track that are nearer to each other than this stand side by side, in degrees. */
const TOUCHING = 1;

/**
 * What waits on the outer track. Each scene stands where the author put it, or else one after the
 * other from the top. Unplaced chapters without scenes come after them.
 */
export function outerRing(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): OuterRing {
  const middles = ringMiddles(story);
  const widths = widthsOf(middles);
  const wedges = [...middles]
    .map(([id, middle]) => ({ id, middle, width: widths.get(id) ?? 0 }))
    .sort((a, b) => a.middle - b.middle)
    .map(({ id, middle, width }) => ({ scene: id, start: toAngle(middle - width / 2), width }));
  const chapterOf = new Map(story.scenes.map(({ id, chapter }) => [id, chapter]));
  const scenes = wedges.filter(({ scene }) => chapterOf.has(scene));
  const groups = [...story.unplacedChapters.map(({ id }) => id), null].flatMap(
    (chapter): OuterGroup[] => {
      const isEmpty = scenes.every(({ scene }) => chapterOf.get(scene) !== chapter);
      const [first, ...others] = runs(wedges, (id) =>
        isEmpty ? id === chapter : chapterOf.get(id) === chapter,
      );
      return first ? [{ chapter, isEmpty, parts: [first, ...others] }] : [];
    },
  );
  return { scenes, groups };
}

/**
 * Joins those of a group that stand side by side, with no other between them. All that stand on
 * the ring come in the order of the clock.
 */
function runs(ring: readonly Wedge[], isOwn: (id: string) => boolean): readonly Part[] {
  const own = ring.flatMap((wedge, i) => {
    if (!isOwn(wedge.scene)) return [];
    const before = ring.at(i - 1) ?? wedge;
    const gap = (wedge.start - before.start - before.width + 720) % 360;
    const isNear = gap < TOUCHING || gap > 360 - TOUCHING;
    return [{ ...wedge, isJoined: isOwn(before.scene) && isNear }];
  });
  // Not in the middle of a run that goes over the top.
  const at = Math.max(
    0,
    own.findIndex(({ isJoined }) => !isJoined),
  );
  const parts: Part[] = [];
  for (const { start, width, isJoined } of [...own.slice(at), ...own.slice(0, at)]) {
    const last = parts.at(-1);
    if (last && isJoined) {
      parts[parts.length - 1] = {
        start: last.start,
        width: ((start - last.start + 360) % 360) + width,
      };
    } else {
      parts.push({ start, width });
    }
  }
  return parts;
}
