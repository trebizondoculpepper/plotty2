import type { Place } from "../storage/device.ts";

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface WindowLimits {
  readonly min: Size;
  readonly max: Size;
}

/** How much of a window has to stay within reach. */
const REACH: Size = { width: 80, height: 40 };

const between = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(Math.max(min, max), value));

/** The place at the size that a window can have on a screen, which is never larger than that. */
export function sized(place: Place, { min, max }: WindowLimits, screen: Size): Place {
  return {
    ...place,
    width: between(place.width, min.width, Math.min(max.width, screen.width)),
    height: between(place.height, min.height, Math.min(max.height, screen.height)),
  };
}

/** The nearest place where enough of the window shows to drag it back. Its title always does. */
export function withinReach(place: Place, screen: Size): Place {
  return {
    ...place,
    x: between(place.x, REACH.width - place.width, screen.width - REACH.width),
    y: between(place.y, 0, screen.height - REACH.height),
  };
}

/** The nearest place where the whole window shows, or as much of it as the screen can hold. */
export function inside(place: Place, screen: Size): Place {
  return {
    ...place,
    x: between(place.x, 0, screen.width - place.width),
    y: between(place.y, 0, screen.height - place.height),
  };
}

/** Where a window opens that was left at a place, perhaps on another screen. */
export function reopened(place: Place, screen: Size): Place {
  const near = withinReach(place, screen);
  return near.x === place.x && near.y === place.y ? place : inside(place, screen);
}
