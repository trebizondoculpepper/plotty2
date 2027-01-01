import { keepChoice, keepSwitch, readChoice, readSwitch } from "../storage/device.ts";
import type { Inspector, Side, ToolKind } from "./inspectors.ts";

/** Whether the Jotter or Stamps is open, and where it stood last. How it floats is kept with the other windows. */
export interface ToolPlace {
  readonly isOpen: boolean;
  readonly isCollapsed: boolean;
  /** Null where it floats, as it does until the author docks it. */
  readonly side: Side | null;
}

const PLACES = ["float", "left", "right"] as const;

export function readToolPlace(kind: ToolKind): ToolPlace {
  const place = readChoice(`${kind}-place`, PLACES, "float");
  return {
    isOpen: readSwitch(`${kind}-open`, false),
    isCollapsed: readSwitch(`${kind}-collapsed`, false),
    side: place === "float" ? null : place,
  };
}

/** Remembers it on this device. Once it is closed, the next one opens where it stood. */
export function keepToolPlace(kind: ToolKind, tool: Inspector | undefined): void {
  const last = readToolPlace(kind);
  if (last.isOpen !== (tool !== undefined)) keepSwitch(`${kind}-open`, !last.isOpen);
  if (!tool) return;
  if (last.isCollapsed !== tool.isCollapsed) keepSwitch(`${kind}-collapsed`, tool.isCollapsed);
  const side = tool.floats ? null : tool.side;
  if (last.side !== side) keepChoice(`${kind}-place`, side ?? "float");
}
