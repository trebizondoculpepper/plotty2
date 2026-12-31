/*
 * Choices that belong to this device and not to the story, such as whether a strip of buttons
 * shows. They never go into a story file.
 */

const PREFIX = "plotty.device.";

/** Whether something is on. A browser that keeps nothing gives what it starts with. */
export function readSwitch(name: string, initial: boolean): boolean {
  try {
    const kept = localStorage.getItem(PREFIX + name);
    return kept === null ? initial : kept === "on";
  } catch {
    return initial;
  }
}

export function keepSwitch(name: string, on: boolean): void {
  try {
    localStorage.setItem(PREFIX + name, on ? "on" : "off");
  } catch {
    // The browser is full or keeps nothing. The choice then lasts until the page closes.
  }
}

/** What another tab has just made of a switch, or null if this was about something else. */
export function switchFrom({ key, newValue }: StorageEvent, name: string): boolean | null {
  // Without a key everything was forgotten.
  return key === null || key === PREFIX + name ? newValue === "on" : null;
}

/** Whether anything was chosen, readable or not. */
export function hasChoice(name: string): boolean {
  try {
    return localStorage.getItem(PREFIX + name) !== null;
  } catch {
    return false;
  }
}

/** As if nothing had been chosen yet. */
export function forget(name: string): void {
  try {
    localStorage.removeItem(PREFIX + name);
  } catch {
    // As with a switch.
  }
}

/** One of several choices. */
export function readChoice<Choice extends string>(
  name: string,
  choices: readonly Choice[],
  initial: Choice,
): Choice {
  try {
    const kept = localStorage.getItem(PREFIX + name);
    return choices.find((choice) => choice === kept) ?? initial;
  } catch {
    return initial;
  }
}

export function keepChoice(name: string, choice: string): void {
  try {
    localStorage.setItem(PREFIX + name, choice);
  } catch {
    // As with a switch.
  }
}

/** The longest list that is kept. What was added first goes first. */
const LONGEST = 500;

/** Ids of things, such as the chapters that are folded. */
export function readList(name: string): readonly string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(PREFIX + name) ?? "[]");
    return Array.isArray(kept) ? kept.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function keepList(name: string, ids: readonly string[]): void {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(ids.slice(-LONGEST)));
  } catch {
    // As with a switch.
  }
}

/** The size of something, in pixels. */
export function readSize(name: string, initial: number): number {
  try {
    const kept = Number.parseFloat(localStorage.getItem(PREFIX + name) ?? "");
    return Number.isFinite(kept) ? kept : initial;
  } catch {
    return initial;
  }
}

export function keepSize(name: string, size: number): void {
  try {
    localStorage.setItem(PREFIX + name, String(size));
  } catch {
    // As with a switch.
  }
}

/** Where a window stands and how large it is, in pixels. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Nothing when none was kept, or something that makes no sense. */
export function readPlace(name: string): Place | null {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(PREFIX + name) ?? "null");
    if (!Array.isArray(kept) || kept.length !== 4 || !kept.every(Number.isFinite)) return null;
    const [x, y, width, height] = kept.map(Number);
    return { x, y, width, height };
  } catch {
    return null;
  }
}

export function keepPlace(name: string, { x, y, width, height }: Place): void {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify([x, y, width, height]));
  } catch {
    // As with a switch.
  }
}
