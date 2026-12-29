/*
 * Tips explain something once. This device remembers which ones the author has closed, apart from
 * the story.
 */
import { keepList, readList } from "../storage/device.ts";

/** Autosave has a tip too, which also chooses where copies are kept. See `autosave.ts`. */
export type TipName = "track" | "dots" | "points" | "notes";

const CLOSED = "tips-closed";
const listeners = new Set<() => void>();
/** Kept here too, for a browser that keeps nothing. */
let closed: readonly string[] | null = null;

export function isTipOpen(name: TipName): boolean {
  closed ??= readList(CLOSED);
  return !closed.includes(name);
}

/** The author has understood it, so it doesn't come back. */
export function closeTip(name: TipName): void {
  // Another tab may have closed others.
  keep([...new Set([...readList(CLOSED), ...(closed ?? []), name])]);
}

/** All tips show again. */
export function resetTips(): void {
  keep([]);
}

export function onTipsChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function keep(names: readonly string[]) {
  closed = names;
  keepList(CLOSED, names);
  for (const listener of listeners) listener();
}
