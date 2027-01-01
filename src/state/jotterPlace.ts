import { keepChoice, keepSwitch, readChoice, readSwitch } from "../storage/device.ts";
import type { Inspector, Side } from "./inspectors.ts";

/** Whether the Jotter is open, and where it stood last. How it floats is kept with the other windows. */
export interface JotterPlace {
  readonly isOpen: boolean;
  readonly isCollapsed: boolean;
  /** Null where it floats, as it does until the author docks it. */
  readonly side: Side | null;
}

const PLACES = ["float", "left", "right"] as const;

export function readJotterPlace(): JotterPlace {
  const place = readChoice("jotter-place", PLACES, "float");
  return {
    isOpen: readSwitch("jotter-open", false),
    isCollapsed: readSwitch("jotter-collapsed", false),
    side: place === "float" ? null : place,
  };
}

/** Remembers it on this device. Once it is closed, the next one opens where it stood. */
export function keepJotterPlace(jotter: Inspector | undefined): void {
  const last = readJotterPlace();
  if (last.isOpen !== (jotter !== undefined)) keepSwitch("jotter-open", !last.isOpen);
  if (!jotter) return;
  if (last.isCollapsed !== jotter.isCollapsed) keepSwitch("jotter-collapsed", jotter.isCollapsed);
  const side = jotter.floats ? null : jotter.side;
  if (last.side !== side) keepChoice("jotter-place", side ?? "float");
}
