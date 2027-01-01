/*
 * The wheel is drawn on a square of 1140 units with its centre at 0, 0, or less without its outer track. Angles are in degrees,
 * clockwise from the top.
 */
/** The size of the letters goes from the largest down to the smallest that can be read. */
export const RING: Ring = { inner: 190, outer: 427, largest: 12, smallest: 8 };
/** Shows which scenes belong to which chapter. */
export const CHAPTERS = { inner: 432, outer: 456 } as const;
/** Turns the story when it is dragged. */
export const STORY_RIM = { inner: 464, outer: 479 } as const;
export const TRACK = { inner: 488, outer: 542 } as const;
/** What the scenes on the track have of it while their chapters show, */
export const TRACK_SCENES = { inner: 488, outer: 522 } as const;
/** and what the bands of these chapters have. */
export const TRACK_CHAPTERS = { inner: 524, outer: 542 } as const;
/** Turns what is unplaced when it is dragged. */
export const UNPLACED_RIM = { inner: 551, outer: 566 } as const;
export const SIZE = 1140;
/** Without the track and its ring, the ring of the story is the outermost one, with as much room round it. */
export const SIZE_OF_BOOK = SIZE - 2 * (UNPLACED_RIM.outer - STORY_RIM.outer);
/** The ring of a wheel for a single chapter, which has no track and nothing in its middle. */
export const CHAPTER_RING: Ring = { inner: 95, outer: 230, largest: 16, smallest: 11 };
export const CHAPTER_RIM = { inner: 236, outer: 258 } as const;

/** Left free on each side of the top, so that the start of the story can be seen. */
const MARGIN = 0.75;

export interface Arc {
  readonly start: number;
  readonly width: number;
}

export interface Band {
  readonly inner: number;
  readonly outer: number;
}

/** Half way between its edges. */
export function middleOf({ inner, outer }: Band): number {
  return (inner + outer) / 2;
}

/** A band with the titles of scenes. */
export interface Ring extends Band {
  readonly largest: number;
  readonly smallest: number;
}

/** Where a part of the story's circle is drawn, which leaves the margin at the top free. */
export function drawn({ start, width }: Arc): Arc {
  const share = (360 - 2 * MARGIN) / 360;
  return { start: MARGIN + start * share, width: width * share };
}

/** The same part on a wheel that is turned by so many degrees. */
export function turned({ start, width }: Arc, turn: number): Arc {
  return { start: onCircle(start + turn), width };
}

/** The angle of its middle, from 0 up to 360. */
export function middle({ start, width }: Arc): number {
  return onCircle(start + width / 2);
}

/** How far an angle is from where a part begins, clockwise. */
export function into({ start }: Arc, angle: number): number {
  return onCircle(angle - start);
}

/** The same direction, from 0 up to 360. */
export function onCircle(angle: number): number {
  const rest = angle % 360;
  return rest < 0 ? rest + 360 : rest;
}

export function point(radius: number, angle: number): string {
  const radians = (angle * Math.PI) / 180;
  return `${round(radius * Math.sin(radians))} ${round(-radius * Math.cos(radians))}`;
}

/** The outline of a part of a band, less than the whole of it. */
export function wedgePath({ inner, outer }: Band, { start, width }: Arc): string {
  const end = start + width;
  const large = width > 180 ? 1 : 0;
  return [
    `M ${point(inner, start)}`,
    `L ${point(outer, start)}`,
    `A ${outer} ${outer} 0 ${large} 1 ${point(outer, end)}`,
    `L ${point(inner, end)}`,
    `A ${inner} ${inner} 0 ${large} 0 ${point(inner, start)}`,
    "Z",
  ].join(" ");
}

/** The outline of a whole band. */
export function bandPath({ inner, outer }: Band): string {
  return [outer, inner]
    .map(
      (radius) =>
        `M 0 ${-radius} A ${radius} ${radius} 0 1 1 0 ${radius} A ${radius} ${radius} 0 1 1 0 ${-radius} Z`,
    )
    .join(" ");
}

/** Whether words that follow the circle here would stand on their heads. */
export function isBelow(angle: number): boolean {
  return angle > 90 && angle < 270;
}

/** The line that words along the circle stand on. It runs so that they are never upside down. */
export function textPath(radius: number, arc: Arc): string {
  const large = arc.width > 180 ? 1 : 0;
  const ends = [point(radius, arc.start), point(radius, arc.start + arc.width)];
  const isBack = isBelow(middle(arc));
  const [from, to] = isBack ? ends.toReversed() : ends;
  return `M ${from} A ${radius} ${radius} 0 ${large} ${isBack ? 0 : 1} ${to}`;
}

/** How far words along the radius are turned, from -90 to 90 degrees, and on which side they are. */
export function alongRadius(angle: number): { readonly turn: number; readonly side: 1 | -1 } {
  return angle <= 180 ? { turn: angle - 90, side: 1 } : { turn: angle - 270, side: -1 };
}

function round(number: number): number {
  return Math.round(number * 100) / 100;
}
