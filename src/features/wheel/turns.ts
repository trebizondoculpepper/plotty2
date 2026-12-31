import { onCircle } from "./geometry.ts";

/**
 * How far the two parts of the wheel of the whole story are turned, each clockwise in degrees from 0
 * up to 360. They are views of the story, and never change it.
 */
export interface Turns {
  /** The hub with its guidance, the ring, and the bands of the chapters in it. */
  readonly story: number;
  /** What waits on the outer track. */
  readonly unplaced: number;
}

export const UNTURNED: Turns = { story: 0, unplaced: 0 };

/** Turns both by as much, so that each scene stays beside what it was beside. */
export function turnBoth({ story, unplaced }: Turns, by: number): Turns {
  return { story: clean(story + by), unplaced: clean(unplaced + by) };
}

/** Without the crumbs of a sum, so that two angles that are the same stay the same. */
function clean(degrees: number): number {
  return onCircle(Math.round(degrees * 1e6) / 1e6);
}

/** Turns the story to an angle, and what waits outside by as much. */
export function turnStoryTo(turns: Turns, to: number): Turns {
  return { ...turnBoth(turns, to - turns.story), story: onCircle(to) };
}
