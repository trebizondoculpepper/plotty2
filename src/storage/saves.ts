/*
 * What happened to each story, beside the copies in this browser: what came of saving it, and what
 * was changed or opened. It has titles and names, and never the texts or notes of the story, or the
 * name of a file. It never leaves the device, apart from the details of an error that an author sends.
 */
import { isAttempt, type Attempt } from "./attempts.ts";
import { answer, inStore, type StoreName } from "./database.ts";

const DESTINATIONS = [
  "browser",
  "tab",
  /** A file, while the menu still said "Save story". */
  "file",
  "download",
  /** A version that the author saved. See versions.ts. */
  "version",
] as const;
const OUTCOMES = [
  "saved",
  /** Without pictures that there was no room for. */
  "partly",
  /** Not saved, because the browser is full. */
  "full",
  /** Not saved for another reason. */
  "refused",
] as const;

/** What helps to find out why something failed. `detailsOf` makes it, so that nothing private is in it. */
export interface Details {
  /** What is shown, copied and sent. */
  readonly text: string;
  readonly code: string;
  readonly operation: string;
  /** Of the Plotty that failed. An entry of History can be older than the page. */
  readonly version: string;
  /** In seconds. */
  readonly at: number;
  /** The same for the same failure, whenever it comes again. */
  readonly failure: string;
  /** Of a report about it, by which Sentry knows it again. Nothing else has it. */
  readonly number: string;
}

export interface Save {
  /** For a copy, its mark. */
  readonly id: string;
  /** The id of the copy that the story has, or would have. */
  readonly story: string;
  readonly at: number;
  readonly to: (typeof DESTINATIONS)[number];
  readonly outcome: (typeof OUTCOMES)[number];
  readonly details?: Details;
}

/** Whether Plotty kept a copy by itself, or the author asked for a file or a version. */
export const isAutosave = ({ to }: Pick<Save, "to">) => to === "browser" || to === "tab";

/** Something else that was done to a story, or that failed. */
interface Deed {
  readonly id: string;
  readonly story: string;
  readonly at: number;
  /** A sentence with the titles as they were then. */
  readonly words: string;
  readonly isDone: boolean;
  /** It was undone, and not done again. */
  readonly isUndone?: boolean;
  /** For an error: what helps to find out why, as it was then. */
  readonly details?: Details;
}

export type Entry = Save | Deed | Attempt;

const SAVES: StoreName = { database: "plotty-saves", store: "saves", key: "id", group: "story" };
/** In the store of this tab, for a story that only the tab keeps. */
const TAB_SAVES = "plotty.tab-saves";

/** Those of one story, in no order. */
export async function readSaves(story: string): Promise<readonly Entry[]> {
  const ofTab = readTabSaves().filter((save) => save.story === story);
  const found: unknown[] = await inStore(SAVES, "readonly", (store) =>
    answer<unknown[]>(store.index("story").getAll(story)),
  ).catch(() => []);
  return [...found.filter(isEntry), ...ofTab];
}

/**
 * What a story had come to when another one went on from it, for that other one. The two share all up
 * to the copy whose mark is `base`, which is from `since`. Others can be given that only the page
 * knows.
 */
export async function sharedSaves(
  from: string,
  to: string,
  base: string | null,
  ofPage: readonly Entry[] = [],
): Promise<{ readonly past: readonly Entry[]; readonly since: number }> {
  const kept = await readSaves(from);
  const last = kept.find(({ id }) => id === base);
  const before = last ? kept.filter(({ at }) => at <= last.at) : [];
  const each = new Map([...ofPage, ...before].map((save) => [save.id, save]));
  const past = [...each.values()].map((save) => ({ ...save, id: `${save.id}.${to}`, story: to }));
  return { past, since: last?.at ?? -Infinity };
}

/** Deletes single ones from this browser, and from this tab. */
export async function dropEntries(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return;
  const left = readTabSaves().filter(({ id }) => !ids.includes(id));
  sessionStorage.setItem(TAB_SAVES, JSON.stringify(left));
  await inStore(SAVES, "readwrite", (store) =>
    Promise.all(ids.map((id) => answer(store.delete(id)))),
  );
}

/** Keeps them in this browser, with those that only this tab had. What is known already stays. */
export async function keepSaves(saves: readonly Entry[]): Promise<void> {
  const all = [...readTabSaves(), ...saves];
  await inStore(SAVES, "readwrite", (store) =>
    Promise.all(
      all.map(async (save) => {
        const old: unknown = await answer(store.get(save.id));
        if (!isEntry(old)) await answer(store.put(save));
      }),
    ),
  );
  sessionStorage.removeItem(TAB_SAVES);
}

/** Keeps them only as long as this tab is open. What is known already stays. */
export function keepTabSaves(saves: readonly Entry[]): void {
  const all = new Map([...saves, ...readTabSaves()].map((save) => [save.id, save]));
  sessionStorage.setItem(TAB_SAVES, JSON.stringify([...all.values()]));
}

/** Marks what was undone, or takes the mark away once it is done again. */
export async function markEntries(ids: readonly string[], isUndone: boolean): Promise<void> {
  const mark = (entry: Entry) => (ids.includes(entry.id) ? { ...entry, isUndone } : entry);
  const ofTab = readTabSaves();
  if (ofTab.some(({ id }) => ids.includes(id)))
    sessionStorage.setItem(TAB_SAVES, JSON.stringify(ofTab.map(mark)));
  await inStore(SAVES, "readwrite", (store) =>
    Promise.all(
      ids.map(async (id) => {
        const old: unknown = await answer(store.get(id));
        if (isEntry(old)) await answer(store.put(mark(old)));
      }),
    ),
  );
}

/** Deletes those of every story that isn't among these. */
export const deleteSaves = (except: readonly string[]): Promise<void> =>
  deleteWhere((story) => !except.includes(story));

/** Deletes those of these stories. */
export const deleteSavesOf = (stories: readonly string[]): Promise<void> =>
  deleteWhere((story) => stories.includes(story));

async function deleteWhere(isGone: (story: string) => boolean): Promise<void> {
  const left = readTabSaves().filter(({ story }) => !isGone(story));
  if (left.length === 0) sessionStorage.removeItem(TAB_SAVES);
  else sessionStorage.setItem(TAB_SAVES, JSON.stringify(left));
  await inStore(SAVES, "readwrite", async (store) => {
    const all = await answer<unknown[]>(store.getAll());
    const gone = all.filter(isEntry).filter(({ story }) => isGone(story));
    await Promise.all(gone.map(({ id }) => answer(store.delete(id))));
  });
}

function readTabSaves(): readonly Entry[] {
  try {
    const kept: unknown = JSON.parse(sessionStorage.getItem(TAB_SAVES) ?? "[]");
    return Array.isArray(kept) ? kept.filter(isEntry) : [];
  } catch {
    return [];
  }
}

const isEntry = (value: unknown): value is Entry =>
  isSave(value) || isDeed(value) || isRequest(value);

/** A request to a service, which is neither a save nor something that was done to the story. */
export const isRequest = (value: unknown): value is Attempt =>
  fieldsOf(value) !== null && typeof value === "object" && value !== null && isAttempt(value);

export function isSave(value: unknown): value is Save {
  const field = fieldsOf(value);
  return (
    field !== null &&
    DESTINATIONS.some((each) => each === field("to")) &&
    OUTCOMES.some((each) => each === field("outcome"))
  );
}

function isDeed(value: unknown): value is Deed {
  const field = fieldsOf(value);
  return (
    field !== null && typeof field("words") === "string" && typeof field("isDone") === "boolean"
  );
}

/** Reads the fields of something that has at least what every entry has. */
function fieldsOf(value: unknown): ((name: string) => unknown) | null {
  if (typeof value !== "object" || value === null) return null;
  const field = (name: string): unknown => Reflect.get(value, name);
  const isOne =
    typeof field("id") === "string" &&
    typeof field("story") === "string" &&
    Number.isFinite(field("at"));
  return isOne && (field("details") === undefined || areDetails(field("details"))) ? field : null;
}

const WORDS: readonly (keyof Details)[] = [
  "text",
  "code",
  "operation",
  "failure",
  "number",
  "version",
];

function areDetails(value: unknown): value is Details {
  return (
    typeof value === "object" &&
    value !== null &&
    WORDS.every((name) => typeof Reflect.get(value, name) === "string") &&
    Number.isFinite(Reflect.get(value, "at"))
  );
}
