import type { Stamp } from "../../model/stamps.ts";
import { isBelow, middle, TRACK, TRACK_SCENES, type Arc, type Ring } from "./geometry.ts";

/** More than these are only counted. */
export const MOST_STAMPS = 3;
/** Half the width of a stamp on the wheel. */
export const STAMP = 8;
/** From the middle of one stamp to that of the next. */
const STEP = 18;

/** Where a stamp stands, by its distance from the centre and its angle from the top. */
export interface StampPlace {
  readonly radius: number;
  readonly angle: number;
}

/** The same for a lightbulb, with half its width. */
export interface BulbPlace extends StampPlace {
  readonly size: number;
}

/** No smaller than this, half as wide, so that it can still be told what it is. */
const SMALLEST = 4;
/** How far out a bulb goes at most, as a share of the ring. The rest is for the title. */
const FARTHEST = 0.6;
const DEGREE = Math.PI / 180;

/** How many marks there are to draw, with "+2" as one of them. */
function marks(stamps: readonly Stamp[]): number {
  return Math.min(stamps.length, MOST_STAMPS + 1);
}

/** The part of a ring that is left for the title of a scene. Its stamps and its bulb stand nearer to the hub. */
export function roomFor(stamps: readonly Stamp[], ring: Ring, bulb: BulbPlace | null): Ring {
  const inner = bulb ? bulb.radius + bulb.size - 2 : ring.inner + marks(stamps) * STEP;
  return { ...ring, inner };
}

/** From the hub outwards, one after the other along the middle of the scene. */
export function onRing({ inner }: Ring, arc: Arc) {
  return (i: number): StampPlace => ({
    radius: inner + STAMP + 4 + i * STEP,
    angle: middle(arc),
  });
}

/** Side by side along the inner edge of the track, from left to right on the page. */
export function onTrack(stamps: readonly Stamp[], arc: Arc) {
  const radius = TRACK.inner + STAMP + 1;
  const step = (STEP / radius) * (180 / Math.PI) * (isBelow(middle(arc)) ? -1 : 1);
  return (i: number): StampPlace => ({
    radius,
    angle: middle(arc) + (i - (marks(stamps) - 1) / 2) * step,
  });
}

/**
 * After the stamps, or farther out where the scene is wide enough for it. On a wheel with very many
 * scenes it is smaller.
 */
export function bulbOnRing(stamps: readonly Stamp[], { inner, outer }: Ring, arc: Arc): BulbPlace {
  const first = inner + STAMP + 4 + marks(stamps) * STEP;
  const half = Math.tan(Math.min(arc.width / 2, 45) * DEGREE);
  const farthest = Math.max(first, inner + (outer - inner) * FARTHEST);
  const radius = Math.min(Math.max(first, (STAMP + 1) / half), farthest);
  return {
    radius,
    angle: middle(arc),
    size: Math.max(SMALLEST, Math.min(STAMP, radius * half - 1)),
  };
}

/**
 * At the last end of a scene on the track, since its grip is at the first. Where its stamps leave no
 * room beside them, it is farther out.
 */
export function bulbOnTrack(stamps: readonly Stamp[], arc: Arc): BulbPlace {
  const beside = TRACK.inner + STAMP + 1;
  const half = (arc.width / 2) * DEGREE * beside;
  const isBeside = stamps.length === 0 || half >= (marks(stamps) * STEP) / 2 + 2 * STAMP + 3;
  const radius = isBeside ? beside : TRACK_SCENES.outer - STAMP - 1;
  const aside = Math.min((STAMP + 3) / radius / DEGREE, arc.width / 2);
  return { radius, angle: arc.start + arc.width - aside, size: STAMP };
}
