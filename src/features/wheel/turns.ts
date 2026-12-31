import type { Turns } from "../../storage/screens.ts";
import { onCircle } from "./geometry.ts";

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

/**
 * Where on the outer track something stands that is seen beside a place of the ring. Both are from
 * where their part of the wheel begins while it isn't turned, as the places in a story are.
 */
export function besideOnTrack(angle: number, { story, unplaced }: Turns): number {
  return clean(angle + story - unplaced);
}
