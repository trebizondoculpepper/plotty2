import { useSyncExternalStore } from "react";
import { keepSwitch, readSwitch } from "../storage/device.ts";

/** What each switch is on this page, also where the browser keeps nothing. */
const states = new Map<string, boolean>();
const listeners = new Set<() => void>();

function onChange(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function stateOf(name: string, initial: boolean): boolean {
  const known = states.get(name);
  if (known !== undefined) return known;
  const kept = readSwitch(name, initial);
  states.set(name, kept);
  return kept;
}

/**
 * A choice that this device remembers, and the way to turn it round. It is the same everywhere on
 * the page, such as in several editors.
 */
export function useSwitch(name: string, initial: boolean): readonly [boolean, () => void] {
  const on = useSyncExternalStore(onChange, () => stateOf(name, initial));
  return [
    on,
    () => {
      keepSwitch(name, !on);
      states.set(name, !on);
      for (const listener of listeners) listener();
    },
  ];
}
