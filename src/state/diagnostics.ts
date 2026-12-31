/*
 * Whether Plotty may send reports about itself. Nothing is sent until the author says so, and what
 * can't be read counts as no. It is for this browser, whichever story is open, and never goes into
 * a story file.
 */
import { forget, keepSwitch, readSwitch, switchFrom } from "../storage/device.ts";

/**
 * What an author has said yes to is what the switch told then. When that grows, this gets a new name,
 * and everybody is asked again. "diagnostics" was without the counts of what is used.
 */
const SWITCH = "diagnostics-and-uses";
const listeners = new Set<() => void>();
/** Kept here too, for a browser that keeps nothing. */
let isAllowed: boolean | null = null;

export function areDiagnosticsAllowed(): boolean {
  isAllowed ??= readSwitch(SWITCH, false);
  return isAllowed;
}

export function allowDiagnostics(allowed: boolean): void {
  // A full browser may refuse the new value, and an old yes must not outlive a no.
  forget(SWITCH);
  keepSwitch(SWITCH, allowed);
  set(allowed);
}

/** Also hears of a choice in another tab. */
export function onDiagnosticsChange(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Goes by each choice and not by the last one, since a no counts even when a yes came after it. */
function onStorage(event: StorageEvent) {
  const allowed = switchFrom(event, SWITCH);
  if (allowed !== null && allowed !== areDiagnosticsAllowed()) set(allowed);
}

function set(allowed: boolean) {
  isAllowed = allowed;
  for (const listener of listeners) listener();
}
