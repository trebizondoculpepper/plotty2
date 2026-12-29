/*
 * What an author last looked at in each story: the view, and the tag that they filtered by. It is
 * kept apart from the copies of the stories, so that nothing that goes wrong here can harm those.
 * It holds ids only, and no words of the story.
 */

export interface Screen {
  /** The id of the view, which this version of the app may not have. */
  readonly view: string;
  /** The id of the tag, which may have been deleted since. */
  readonly tag: string | null;
}

/** In the store of all tabs: a screen for each copy, the one that changed last at the end. */
const SCREENS = "plotty.screens";
/** In the store of this tab: the screen of the story that it has open. */
const TAB_SCREEN = "plotty.tab-screen";
/** As many as there are copies. */
const MOST_SCREENS = 8;

/** The screen of a copy, whichever tab it was open in, or null if there is none. */
export function readScreen(copy: string): Screen | null {
  return readAll().find(([id]) => id === copy)?.[1] ?? null;
}

export function keepScreen(copy: string, screen: Screen): void {
  const others = readAll().filter(([id]) => id !== copy);
  const all = [...others, [copy, screen] as const].slice(-MOST_SCREENS);
  tryTo(() => localStorage.setItem(SCREENS, JSON.stringify(all)));
}

export function readTabScreen(): Screen | null {
  return toScreen(tryTo((): unknown => JSON.parse(sessionStorage.getItem(TAB_SCREEN) ?? "null")));
}

export function keepTabScreen(screen: Screen): void {
  tryTo(() => sessionStorage.setItem(TAB_SCREEN, JSON.stringify(screen)));
}

/** Forgets the screens of every story. */
export function dropScreens(): void {
  tryTo(() => sessionStorage.removeItem(TAB_SCREEN));
  tryTo(() => localStorage.removeItem(SCREENS));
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
  return typeof view === "string" ? { view, tag } : null;
}

function tryTo<Result>(run: () => Result): Result | null {
  try {
    return run();
  } catch {
    return null;
  }
}
