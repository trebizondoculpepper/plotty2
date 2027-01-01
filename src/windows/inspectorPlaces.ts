import type { Docked, Kind } from "../state/inspectors.ts";
import type { Place } from "../storage/device.ts";

/** A place that this device remembers under a name, and where a window stands before it is moved. */
export interface Stand {
  readonly name: string;
  readonly start: Place;
}

/** Whether an Inspector stands beside the page, where it hides nothing of it. */
export function isBeside({ dock }: { readonly dock: Pick<Docked, "side"> | null }): boolean {
  return dock !== null && dock.side !== "bottom";
}

const inTheMiddle = (): Place => ({
  x: (window.innerWidth - 480) / 2,
  y: 80,
  width: 480,
  height: 640,
});

/** How far the Jotter stands from the edges of the window at first, in pixels. */
const EDGE = 16;

/** Where the Jotter, or an Inspector that was opened for a thing of this kind, floats. */
export function standOf(kind: Kind): Stand {
  switch (kind) {
    case "jotter": {
      const size = { width: 310, height: 330 };
      return {
        name: "jotter",
        start: { x: EDGE, y: window.innerHeight - size.height - EDGE, ...size },
      };
    }
    case "scene":
      return { name: "edit-scene", start: { x: 24, y: 240, width: 560, height: 480 } };
    case "chapter":
      return {
        name: "chapter",
        start: { x: window.innerWidth - 504, y: 120, width: 480, height: 600 },
      };
    case "tag":
      return { name: "tag", start: inTheMiddle() };
    case "idea":
      return { name: "idea", start: inTheMiddle() };
  }
}

/** What one of several Inspectors about the same thing is called, such as "Ash (2)". */
export const viewName = (name: string, { view }: { readonly view: number | null }) =>
  view === null ? name : `${name} (${view})`;
