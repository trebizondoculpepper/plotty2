/*
 * What an author last looked at in each story: the view, the tag that they filtered by, and how far
 * they turned the wheel. It is
 * kept apart from the copies of the stories, so that nothing that goes wrong here can harm those.
 * It holds ids only, and no words of the story.
 */

/**
 * How far the two parts of the wheel of the whole story are turned, each clockwise in degrees from 0
 * up to 360. They are views of the story, and never change it.
 */
export interface Turns {
  /** The hub with its guidance, the ring, and the bands of the chapters in it. */
  readonly story: number;
  /** What waits on the outer track. */
  readonly unplaced: number;
}

export const UNTURNED: Turns = { story: 0, unplaced: 0 };

export interface Screen {
  /** The id of the view, which this version of the app may not have. */
  readonly view: string;
  /** The id of the tag, which may have been deleted since. */
  readonly tag: string | null;
  readonly turns: Turns;
}

/** In the store of all tabs: a screen for each copy, the one that changed last at the end. */
const SCREENS = "plotty.screens";
/** In the store of this tab: the screen of the story that it has open. */
const TAB_SCREEN = "plotty.tab-screen";

/** The screen of a copy, whichever tab it was open in, or null if there is none. */
export function readScreen(copy: string): Screen | null {
  return readAll().find(([id]) => id === copy)?.[1] ?? null;
}

export function keepScreen(copy: string, screen: Screen): void {
  const others = readAll().filter(([id]) => id !== copy);
  const all = [...others, [copy, screen] as const];
  tryTo(() => localStorage.setItem(SCREENS, JSON.stringify(all)));
}

export function readTabScreen(): Screen | null {
  return toScreen(tryTo((): unknown => JSON.parse(sessionStorage.getItem(TAB_SCREEN) ?? "null")));
}

export function keepTabScreen(screen: Screen): void {
  tryTo(() => sessionStorage.setItem(TAB_SCREEN, JSON.stringify(screen)));
}

/** Forgets the screens of these copies. */
export function dropScreensOf(copies: readonly string[]): void {
  const left = readAll().filter(([id]) => !copies.includes(id));
  if (left.length === 0) tryTo(() => localStorage.removeItem(SCREENS));
  else tryTo(() => localStorage.setItem(SCREENS, JSON.stringify(left)));
}

export function dropTabScreen(): void {
  tryTo(() => sessionStorage.removeItem(TAB_SCREEN));
}

/** Leaves out whatever makes no sense. */
function readAll(): readonly (readonly [string, Screen])[] {
  const kept = tryTo((): unknown => JSON.parse(localStorage.getItem(SCREENS) ?? "[]"));
  if (!Array.isArray(kept)) return [];
  return kept.flatMap((entry: unknown) => {
    if (!Array.isArray(entry)) return [];
    const id: unknown = entry[0];
    const screen = toScreen(entry[1]);
    return typeof id === "string" && screen ? [[id, screen] as const] : [];
  });
}

function toScreen(value: unknown): Screen | null {
  if (typeof value !== "object" || value === null || !("view" in value)) return null;
  const { view } = value;
  const tag = "tag" in value && typeof value.tag === "string" ? value.tag : null;
  const turns = "turns" in value ? toTurns(value.turns) : UNTURNED;
  return typeof view === "string" ? { view, tag, turns } : null;
}

/** An angle that makes no sense counts as none, and leaves the other one alone. */
function toTurns(value: unknown): Turns {
  if (typeof value !== "object" || value === null) return UNTURNED;
  const story = "story" in value ? toAngle(value.story) : 0;
  const unplaced = "unplaced" in value ? toAngle(value.unplaced) : 0;
  return { story, unplaced };
}

function toAngle(value: unknown): number {
  return typeof value === "number" && value >= 0 && value < 360 ? value : 0;
}

function tryTo<Result>(run: () => Result): Result | null {
  try {
    return run();
  } catch {
    return null;
  }
}
