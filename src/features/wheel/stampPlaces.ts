import type { Stamp } from "../../model/stamps.ts";
import { isBelow, middle, TRACK, type Arc, type Ring } from "./geometry.ts";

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

/** How many marks there are to draw, with "+2" as one of them. */
function marks(stamps: readonly Stamp[]): number {
  return Math.min(stamps.length, MOST_STAMPS + 1);
}

/** The part of a ring that is left for the title of a scene. Its stamps stand nearer to the hub. */
export function roomFor(stamps: readonly Stamp[], ring: Ring): Ring {
  return { ...ring, inner: ring.inner + marks(stamps) * STEP };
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
