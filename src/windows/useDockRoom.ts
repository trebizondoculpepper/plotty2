import { useSyncExternalStore } from "react";
import type { DockRoom } from "../state/inspectors.ts";

/** The least that a dock and the page between the docks need, in pixels. */
const DOCK = 320;
const PAGE = 440;

function onResize(changed: () => void) {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
}

/** How many docks there is room for beside the page. */
export function useDockRoom(): DockRoom {
  return useSyncExternalStore(onResize, () => {
    if (window.innerWidth >= PAGE + 2 * DOCK) return 2;
    return window.innerWidth >= PAGE + DOCK ? 1 : 0;
  });
}
