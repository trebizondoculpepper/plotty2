import { useSyncExternalStore } from "react";
import type { Band } from "./geometry.ts";

/** Half as wide as a grip is for a mouse, in pixels, */
export const GRIP_HALF = 12;
/** and half of what takes a finger. */
const FINGER_HALF = 22;

/** The circle that takes the pointer on a grip, in units of the drawing. It is in the middle of its wedge. */
export interface GripRoom {
  /** How far its middle is from that of the wheel. */
  readonly radius: number;
  readonly reach: number;
}

/** How far the middle of a grip is from the edge of its scene. */
export const gripInset = (unit: number) => GRIP_HALF * unit + 2;

/** The room of the grip on a placed scene, whether it shows or not. */
export function gripRoom({ outer }: Band, unit: number, isFinger: boolean): GripRoom {
  return { radius: outer - gripInset(unit), reach: (isFinger ? FINGER_HALF : GRIP_HALF) * unit };
}

const COARSE = "(pointer: coarse)";

/** Whether the grips take a finger. The style sheet asks the same. */
export function useFinger(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(COARSE);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => matchMedia(COARSE).matches,
    () => false,
  );
}
