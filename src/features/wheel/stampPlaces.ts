import type { Stamp } from "../../model/stamps.ts";
import type { GripRoom } from "./grip.ts";
import {
  isBelow,
  middle,
  middleOf,
  TRACK,
  TRACK_SCENES,
  type Arc,
  type Band,
  type Ring,
} from "./geometry.ts";
import { LINE, type Label } from "./labels.ts";

/** More than these are only counted. */
const MOST_STAMPS = 3;
/** Half the width of a stamp on the wheel. */
export const STAMP = 8;
/** From the middle of one stamp to that of the next. */
const STEP = 18;
/** Half the width of a stamp with its edge. */
const EDGE = STAMP + 1;
/** From there to the sides of the scene, where a line shows that it is selected. */
const GAP = 3;

/** Where a stamp stands, by its distance from the centre and its angle from the top. */
interface StampPlace {
  readonly radius: number;
  readonly angle: number;
}

/** The stamps of a scene that are drawn, and the others, which a number stands for. */
export interface StampRow {
  readonly shown: readonly Stamp[];
  readonly hidden: readonly Stamp[];
  /** The number comes after the last one that is shown. */
  readonly placeOf: (i: number) => StampPlace;
}

/** The same for a lightbulb, with half its width. */
export interface BulbPlace extends StampPlace {
  readonly size: number;
}

/** How much of the room between its sides a bulb takes, so that it never covers the next one. */
const SHARE = 0.88;
/** How far out a bulb goes at most, as a share of the ring. The rest is for the title. */
const FARTHEST = 0.6;
const DEGREE = Math.PI / 180;

/** How many marks there are to draw, with "+2" as one of them. */
function marks(stamps: readonly Stamp[]): number {
  return Math.min(stamps.length, MOST_STAMPS + 1);
}

/** The part of a ring that is left for the title of a scene. Its bulb stands nearer to the hub. */
export function roomFor(ring: Ring, bulb: BulbPlace | null): Ring {
  return bulb ? { ...ring, inner: bulb.radius + bulb.size - 2 } : ring;
}

/**
 * Along the outer edge of a scene, like the signs at one end of a menu bar: the first at the
 * clockwise end, and the others anticlockwise from it. So the first never moves. They end where the
 * title is, or the grip, which keeps its room while it doesn't show.
 */
export function onRing(
  stamps: readonly Stamp[],
  { outer }: Band,
  arc: Arc,
  title: Label,
  grip: GripRoom | null,
): StampRow {
  const radius = outer - EDGE - GAP;
  const first = Math.asin((EDGE + GAP) / radius) / DEGREE;
  const step = (2 * Math.asin(STEP / 2 / radius)) / DEGREE;
  const placeOf = (i: number) => ({ radius, angle: arc.start + arc.width - first - i * step });
  /** The title runs along the middle, as high as its lines. */
  const high = title.lines.length === 0 ? 0 : (title.lines.length * title.size * LINE) / 2;
  const isFree = (i: number) => {
    const fromStart = arc.width - first - i * step;
    // Measured straight across, and a scene can be wider than a quarter of the circle.
    if (fromStart < first) return false;
    const angle = fromStart - arc.width / 2;
    const across = angle >= 90 ? Infinity : radius * Math.sin(angle * DEGREE);
    if (title.lines.length > 0 && across < high + EDGE + 1) return false;
    if (!grip) return true;
    const apart = Math.hypot(across, radius * Math.cos(angle * DEGREE) - grip.radius);
    return across > 0 && apart >= grip.reach + EDGE;
  };
  let room = 0;
  while (room <= MOST_STAMPS && isFree(room)) room++;
  return { ...split(stamps, room), placeOf };
}

/** Which stamps show where there is room for so many marks. The number takes the room of one. */
function split(stamps: readonly Stamp[], room: number): Omit<StampRow, "placeOf"> {
  if (room === 0) return { shown: [], hidden: [] };
  const most = Math.min(room, MOST_STAMPS);
  const shown = stamps.length <= most ? stamps.length : Math.min(room - 1, MOST_STAMPS);
  return { shown: stamps.slice(0, shown), hidden: stamps.slice(shown) };
}

/** Side by side along the inner edge of the track, from left to right on the page. */
export function onTrack(stamps: readonly Stamp[], arc: Arc): StampRow {
  const radius = TRACK.inner + STAMP + 1;
  const step = (STEP / radius) * (180 / Math.PI) * (isBelow(middle(arc)) ? -1 : 1);
  return {
    ...split(stamps, MOST_STAMPS + 1),
    placeOf: (i) => ({ radius, angle: middle(arc) + (i - (marks(stamps) - 1) / 2) * step }),
  };
}

/**
 * Next to the hub, or farther out where the scene is wide enough for it. On a wheel with very many
 * scenes it is smaller.
 */
export function bulbOnRing({ inner, outer }: Ring, arc: Arc): BulbPlace {
  const first = inner + STAMP + 4;
  const half = Math.tan(Math.min(arc.width / 2, 45) * DEGREE);
  const farthest = Math.max(first, inner + (outer - inner) * FARTHEST);
  const radius = Math.min(Math.max(first, STAMP / SHARE / half), farthest);
  return {
    radius,
    angle: middle(arc),
    size: Math.min(STAMP, radius * half * SHARE),
  };
}

/** At the end of a chapter in its band. Where it is very short, the bulb is smaller. */
export function bulbOnBand(band: Band, { start, width }: Arc): BulbPlace {
  const radius = middleOf(band);
  const half = (width / 2) * DEGREE * radius;
  const most = Math.min(STAMP, (band.outer - band.inner) / 2 - 1);
  const size = Math.min(most, half * SHARE);
  return { radius, angle: start + width - Math.min(size + 3, half) / radius / DEGREE, size };
}

/** The part of a chapter in its band, or of a scene on the track, that is left for the title. */
export function besideBulb({ start, width }: Arc, { radius, size }: BulbPlace): Arc {
  return { start, width: Math.max(0, width - (2 * size + 3) / radius / DEGREE) };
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
  const size = Math.min(STAMP, half * SHARE);
  const aside = Math.min((size + 3) / radius / DEGREE, arc.width / 2);
  return { radius, angle: arc.start + arc.width - aside, size };
}
