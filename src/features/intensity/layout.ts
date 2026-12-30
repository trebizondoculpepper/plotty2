import type { GraphLine, IntensityGraph } from "../../model/intensityGraph.ts";
import { INTENSITY, nearestIntensity } from "../../model/tagLinks.ts";
import { tagWords } from "../../model/tags.ts";
import type { Measure } from "../../ui/measure.ts";

/** The height of one whole step of intensity, in pixels like everything here. */
const STEP = 44;
/** The arrows above and below a point: how far from its middle they begin and end. */
export const ARROWS = { from: 17, to: 23 } as const;
/** Above the highest line, for the titles of the chapters, and for roles and arrows. */
export const TOP = 56;
export const BOTTOM = TOP + (INTENSITY.max - INTENSITY.min) * STEP;
/** The numbers of the scenes stand below the lowest line, with room for the arrow of a point. */
export const NUMBERS = BOTTOM + 42;
const NARROWEST = 44;
/** Lines at the same height are this far apart, or less when there are many. */
const APART = 5;
/** All of them together stay well within half a step. */
const MOST_APART = 16;
const NAME_HEIGHT = 20;
const NAME_SIZE = 14;
const LONGEST_NAME = 200;
/** The heading over the unplaced scenes. */
const UNPLACED_WORD = 76;
const ROLE_SIZE = 11;

export interface Layout {
  readonly width: number;
  /** The middle of a column of placed scenes. Halves give its edges. */
  readonly x: (column: number) => number;
  readonly unplacedX: (column: number) => number;
  readonly columnWidth: number;
  /** Where the names of the lines begin. */
  readonly namesAt: number;
  readonly namesWidth: number;
}

/** The intensity after a point that had `from` was dragged down by so many pixels. */
export function pulledTo(from: number, down: number): number {
  return nearestIntensity(from - down / STEP);
}

export function yOf(intensity: number): number {
  return TOP + (INTENSITY.max - intensity) * STEP;
}

/** Columns share the room that there is, and never get so narrow that they can't be pressed. */
export function layOut(
  { columns, unplaced, lines }: IntensityGraph,
  room: number,
  measure: Measure,
): Layout {
  const names = lines.map(({ tag }) => measure(tagWords(tag)) * NAME_SIZE);
  const namesWidth = Math.min(LONGEST_NAME, Math.max(0, ...names)) + 24;
  const unplacedWidth =
    unplaced.length === 0 ? 0 : Math.max(unplaced.length * NARROWEST, UNPLACED_WORD) + 24;
  const left = room - namesWidth - unplacedWidth;
  const columnWidth = Math.max(NARROWEST, columns.length === 0 ? 0 : left / columns.length);
  const namesAt = columns.length * columnWidth;
  const unplacedAt = namesAt + namesWidth + 12;
  return {
    width: namesAt + namesWidth + unplacedWidth,
    x: (column) => (column + 0.5) * columnWidth,
    unplacedX: (column) => unplacedAt + (column + 0.5) * NARROWEST,
    columnWidth,
    namesAt,
    namesWidth,
  };
}

/**
 * How far each line stands from its real height in a column, so that lines at the same height can
 * all be seen. The key is the tag, the column and the intensity.
 */
export function sideBySide(
  lines: readonly GraphLine[],
): (tag: string, x: number, intensity: number) => number {
  const together = new Map<string, string[]>();
  for (const { tag, stretches } of lines) {
    const spots = new Set(
      stretches
        .flatMap(({ from, to }) => [from, to])
        .map(({ x, intensity }) => `${x} ${intensity}`),
    );
    for (const spot of spots) together.set(spot, [...(together.get(spot) ?? []), tag.id]);
  }
  return (tag, x, intensity) => {
    const group = together.get(`${x} ${intensity}`) ?? [];
    const at = group.indexOf(tag);
    if (at < 0 || group.length === 1) return 0;
    return (at - (group.length - 1) / 2) * Math.min(APART, MOST_APART / (group.length - 1));
  };
}

/** Moves names down as far as they need to not cover each other, and then up from the bottom. */
export function spreadNames(heights: readonly number[]): readonly number[] {
  const order = heights.map((_, i) => i).sort((a, b) => heights[a] - heights[b] || a - b);
  const places = [...heights];
  let free = -Infinity;
  for (const i of order) {
    places[i] = Math.max(heights[i], free);
    free = places[i] + NAME_HEIGHT;
  }
  let limit = BOTTOM;
  for (const i of order.reverse()) {
    places[i] = Math.min(places[i], limit);
    limit = places[i] - NAME_HEIGHT;
  }
  // More names than fit go on below the graph.
  const over = Math.max(0, TOP - NAME_HEIGHT - Math.min(Infinity, ...places));
  return places.map((place) => place + over);
}

export interface Role {
  readonly tag: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

/** How far an arrow reaches to each side. */
const ARROW_HALF = 4;

/**
 * Whether a role stands where the arrows of a point are, also one of the scene beside it. The
 * pop-up says the role of the point too, so the word gives way to the arrows while they show.
 */
export function isUnderArrows(
  { text, x, y }: Role,
  point: { readonly left: number; readonly top: number },
  measure: Measure,
): boolean {
  const half = (measure(text) * ROLE_SIZE) / 2;
  return (
    Math.abs(x - point.left) < half + ARROW_HALF &&
    y > point.top - ARROWS.to &&
    y - ROLE_SIZE < point.top + ARROWS.to
  );
}

/** Whether all roles can show without covering each other. */
export function haveRoom(roles: readonly Role[], measure: Measure): boolean {
  const boxes = roles
    .map(({ text, x, y }) => ({ x, y, half: (measure(text) * ROLE_SIZE) / 2 + 3 }))
    .sort((a, b) => a.x - b.x);
  return boxes.every((one, i) =>
    boxes
      .slice(i + 1)
      .every(
        (other) =>
          other.x - one.x >= one.half + other.half || Math.abs(one.y - other.y) >= ROLE_SIZE + 2,
      ),
  );
}
