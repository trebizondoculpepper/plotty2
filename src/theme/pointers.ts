/*
 * Every skin can have a pointer of its own, as `--pointer` in its style sheet. Whether it shows is
 * remembered on this device. Without it, or in a browser that can't draw it, the pointer of the
 * computer shows.
 */
import { useSyncExternalStore } from "react";
import { keepSwitch, readSwitch } from "../storage/device.ts";

const SWITCH = "themed-pointers";
const listeners = new Set<() => void>();
let isOn = true;

function show(on: boolean) {
  isOn = on;
  document.documentElement.toggleAttribute("data-themed-pointers", on);
  for (const tell of listeners) tell();
}

/** Does what this device remembers. They start on. */
export function showChosenPointers(): void {
  show(readSwitch(SWITCH, true));
}

export function turnPointers(on: boolean): void {
  keepSwitch(SWITCH, on);
  show(on);
}

function onChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether skins have pointers of their own. */
export function useThemedPointers(): boolean {
  return useSyncExternalStore(onChange, () => isOn);
}
