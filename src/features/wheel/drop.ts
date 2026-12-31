import type { ChapterOnTrack, ChapterSpot } from "../../model/chapters.ts";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { toAngle } from "../../model/track.ts";
import {
  CHAPTER_RING,
  CHAPTERS,
  into,
  middle,
  onCircle,
  RING,
  TRACK,
  type Arc,
} from "./geometry.ts";

export interface Drawn {
  readonly scene: string;
  readonly arc: Arc;
}

/** A chapter without scenes, which has a small part of the ring to put some there. */
interface EmptyPart {
  readonly chapter: string;
  readonly arc: Arc;
}

interface Places {
  /** Every placed scene, clockwise, also those of chapters that don't show. */
  readonly ring: readonly Drawn[];
  /** One in an unplaced chapter takes scenes beside it. Anywhere else they stand on their own. */
  readonly track: readonly (Drawn & { readonly isInChapter: boolean })[];
  /** The unplaced chapters without scenes, which take some where they stand on the track. */
  readonly waiting: readonly EmptyPart[];
  /** How far the outer track is turned. */
  readonly turn: number;
  readonly empty: readonly EmptyPart[];
  /** Whether a scene shows, or a chapter without any. */
  readonly isShown: (id: string) => boolean;
}

/** A little into the hub still counts as the ring. */
const INTO_HUB = 10;
/** So does the space beyond the track for the track. */
const BEYOND = 20;
/** Between the book and what waits outside it. */
const BETWEEN = (CHAPTERS.outer + TRACK.inner) / 2;

/** Where scenes land that are dropped at a point of the wheel, seen from its centre. */
export function spotOn(x: number, y: number, places: Places): SceneSpot | null {
  const radius = Math.hypot(x, y);
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  if (radius < RING.inner - INTO_HUB || radius > TRACK.outer + BEYOND) return null;

  if (radius > BETWEEN) {
    const isUnder = ({ arc }: { readonly arc: Arc }) => into(arc, angle) < arc.width;
    const chapter = places.waiting.find(isUnder);
    if (chapter) return { endOf: chapter.chapter };
    const under = places.track.find(isUnder);
    return under?.isInChapter ? sideOf(under, angle) : { at: toAngle(angle - places.turn) };
  }
  const under = nearest([...places.ring, ...places.empty], angle);
  if (!under) return null;
  if ("chapter" in under) return places.isShown(under.chapter) ? { endOf: under.chapter } : null;
  return places.isShown(under.scene) ? sideOf(under, angle) : null;
}

/** A chapter on the big wheel, also one that doesn't show. */
interface ChapterPlace {
  readonly chapter: string;
  readonly arc: Arc;
  readonly isShown: boolean;
}

interface OuterPlaces {
  /** The unplaced chapters, each with all parts of its band. */
  readonly chapters: readonly {
    readonly chapter: string;
    readonly arc: Arc;
    readonly otherArcs?: readonly Arc[];
  }[];
  /** How far the outer track is turned. */
  readonly turn: number;
}

/**
 * Where a chapter lands that is dropped at a point of the wheel: on the first half of another it
 * comes before it. On the outer track it leaves the book, and stands where it is dropped, or at the
 * edge of the band that it is dropped on. Over itself, over one that doesn't show and in the hub it
 * lands nowhere.
 */
export function chapterSpotOn(
  x: number,
  y: number,
  chapters: readonly ChapterPlace[],
  outside: OuterPlaces,
  moving: string,
): ChapterSpot | ChapterOnTrack | null {
  const radius = Math.hypot(x, y);
  if (radius < RING.inner - INTO_HUB || radius > TRACK.outer + BEYOND) return null;
  const angle = onCircle((Math.atan2(x, -y) * 180) / Math.PI);
  if (radius > BETWEEN) return trackSpotOn(angle, outside, moving);
  const under = nearest(chapters, angle);
  if (!under?.isShown || under.chapter === moving) return null;
  const isBefore = onCircle(angle - middle(under.arc)) >= 180;
  return isBefore ? { before: under.chapter } : { after: under.chapter };
}

function trackSpotOn(
  angle: number,
  { chapters, turn }: OuterPlaces,
  moving: string,
): ChapterOnTrack | null {
  const parts = chapters.flatMap(({ chapter, arc, otherArcs = [] }) =>
    [arc, ...otherArcs].map((part) => ({ chapter, arc: part })),
  );
  const under = parts.find(({ arc }) => into(arc, angle) < arc.width);
  if (!under) return { at: toAngle(angle - turn), beside: null };
  const { chapter, arc } = under;
  if (chapter === moving) return null;
  return onCircle(angle - middle(arc)) >= 180
    ? { at: toAngle(arc.start - turn), beside: { before: chapter } }
    : { at: toAngle(arc.start + arc.width - turn), beside: { after: chapter } };
}

/**
 * Where a scene lands that is dropped on the wheel of a chapter: at the nearest edge of a wedge.
 * Without a hub, all of the circle counts.
 */
export function spotInChapter(
  x: number,
  y: number,
  ring: readonly Drawn[],
  chapter: string,
): SceneSpot | null {
  if (Math.hypot(x, y) > CHAPTER_RING.outer + BEYOND) return null;
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  const beside = nearest(ring, angle);
  return beside ? sideOf(beside, angle) : { endOf: chapter };
}

/** The part under an angle. The gap where the story starts belongs to what is on each side. */
function nearest<Part extends { readonly arc: Arc }>(
  parts: readonly Part[],
  angle: number,
): Part | undefined {
  const away = ({ arc }: Part) => {
    const past = into(arc, angle);
    return past < arc.width ? 0 : Math.min(past - arc.width, 360 - past);
  };
  return parts.toSorted((a, b) => away(a) - away(b)).at(0);
}

function sideOf({ scene, arc }: Drawn, angle: number): SceneSpot {
  return onCircle(angle - middle(arc)) >= 180 ? { before: scene } : { after: scene };
}
