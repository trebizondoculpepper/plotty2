/*
 * The copies of stories that this browser keeps by itself. Each is a story file as text, so that
 * it is checked like any other file when it comes back. Nothing here leaves the device.
 */
import { newId } from "../model/id.ts";
import type { StoredImage } from "./readStory.ts";

export interface Copy {
  readonly id: string;
  readonly title: string;
  readonly savedAt: number;
  /** The page that wrote it. Every time that a page opens it is another one. */
  readonly writer: string;
  /** Different after each writing. */
  readonly mark: string;
  /** Without the images of its pictures. */
  readonly file: string;
  /**
   * Those images, unless there was no room for some. A copy without this field was kept in a hurry,
   * and goes with the images of the one before it.
   */
  readonly images?: readonly StoredImage[];
  /** The name of the file that the author saved or loaded, if the story is still the same. */
  readonly inFile?: string;
  /** Only when the database refused it, and a page that closed left it: whose place it takes. */
  readonly waiting?: { readonly base: string | null };
}

const MOST_COPIES = 8;
/** How long the browser gets to open its database, in milliseconds. */
const PATIENCE = 4000;

const DATABASE = "plotty";
const COPIES = "copies";
/** In the store of this tab: the id of its copy, and the copy itself if only the tab keeps it. */
const TAB = "plotty.tab";
const TAB_COPY = "plotty.tab-copy";
/** The copies of only this tab that couldn't be opened whole, which a new one would replace. */
const TAB_ORIGINALS = "plotty.tab-originals";
/** In the store of all tabs: what a page still had to save when it closed. */
const LAST_MOMENT = "plotty.last-moment.";
/** There too, for a copy: images that came with its last moment and that the database had no room for. */
const LEFT_OUT = "plotty.left-out.";

/** Every copy in this browser, the newest first. Something that isn't one is left alone. */
export async function readCopies(): Promise<readonly Copy[]> {
  const waiting = await saveLastMoments();
  const kept = await inDatabase("readonly", async (store) =>
    newestFirst(await answer(store.getAll())),
  );
  const others = kept
    .filter(({ id }) => !waiting.some((copy) => copy.id === id))
    .map((copy): Copy => ({ ...copy, images: allImages(copy) }));
  tryTo(() => {
    for (const key of keysWith(LEFT_OUT)) {
      if (!kept.some(({ id }) => key === LEFT_OUT + id)) localStorage.removeItem(key);
    }
  });
  // One without images goes with those of the copy whose place it would have taken.
  const whole = waiting.map((copy): Copy => {
    const before = kept.find(({ id }) => id === copy.id);
    const images = copy.images ?? (before && allImages(before));
    return images ? { ...copy, images } : copy;
  });
  return newestFirst([...whole, ...others]);
}

/**
 * Keeps a copy in place of the one it came from, whose mark is `base`. If another tab has written
 * there since, both are kept, and this one gets an id of its own. Gives the copy as it is kept.
 */
export function keepCopy(copy: Copy, base: string | null): Promise<Copy> {
  return inDatabase("readwrite", async (store) => {
    const old: unknown = await answer(store.get(copy.id));
    const own = isCopy(old) && old.writer === copy.writer;
    // The same page has saved something later already.
    if (own && old.savedAt > copy.savedAt) return old;
    const free = old === undefined || own || (isCopy(old) && old.mark === base);
    // What was kept in a hurry has the words only.
    const images = copy.images ?? (isCopy(old) ? old.images : undefined);
    const whole = images ? { ...copy, images } : copy;
    const kept = free ? whole : { ...whole, id: newId([copy.id]) };
    await answer(store.put(kept));
    const tooMany = newestFirst(await answer(store.getAll())).slice(MOST_COPIES);
    await Promise.all(tooMany.map(({ id }) => answer(store.delete(id))));
    return kept;
  });
}

/**
 * Keeps the words of a copy, and as many of its images as there is room for, the oldest first. Gives
 * the copy as it is kept, and the ids of the pictures whose images aren't.
 */
export async function keepWhatFits(
  copy: Copy,
  keep: (copy: Copy) => Copy | Promise<Copy>,
): Promise<{ readonly kept: Copy; readonly leftOut: readonly string[] }> {
  const images = copy.images ?? [];
  for (let fits = images.length; ; fits--) {
    try {
      // Each try shows whether one image fewer is needed.
      // oxlint-disable-next-line eslint/no-await-in-loop
      const kept = await keep({ ...copy, images: images.slice(0, fits) });
      return { kept, leftOut: images.slice(fits).map(({ id }) => id) };
    } catch (error) {
      if (fits === 0 || !isFull(error)) throw error;
    }
  }
}

function isFull(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

/** Deletes all copies, whichever tab they come from. */
export async function deleteCopies(): Promise<void> {
  sessionStorage.removeItem(TAB_COPY);
  sessionStorage.removeItem(TAB_ORIGINALS);
  sessionStorage.removeItem(TAB);
  for (const key of [...keysWith(LAST_MOMENT), ...keysWith(LEFT_OUT)]) localStorage.removeItem(key);
  await inDatabase("readwrite", (store) => answer(store.clear()));
}

/** The id of the copy that this tab had last. */
export function readTab(): string | null {
  return tryTo(() => sessionStorage.getItem(TAB));
}

export function keepTab(id: string): void {
  tryTo(() => sessionStorage.setItem(TAB, id));
}

/** The copy that only this tab keeps. It survives a refresh, and goes when the tab closes. */
export function readTabCopy(): Copy | null {
  return tryTo(() => parseCopy(sessionStorage.getItem(TAB_COPY)));
}

/** Throws when the browser refuses. */
export function keepTabCopy(copy: Copy): Copy {
  sessionStorage.setItem(TAB_COPY, JSON.stringify(copy));
  return copy;
}

/**
 * Sets the copy of this tab aside as it is, beside those that were before it, and says whether that
 * worked. The same copy is set aside once, however often the page opens.
 */
export function setTabCopyAside(copy: Copy): boolean {
  const others = readTabOriginals();
  if (others.some(({ mark, file }) => mark === copy.mark && file === copy.file)) return true;
  // Another copy can have its id, from when the browser kept this story.
  const aside = { ...copy, id: newId([copy.id, ...others.map(({ id }) => id)]) };
  return (
    tryTo(() => {
      sessionStorage.setItem(TAB_ORIGINALS, JSON.stringify([aside, ...others]));
      return true;
    }) ?? false
  );
}

export function readTabOriginals(): readonly Copy[] {
  const kept = tryTo((): unknown => JSON.parse(sessionStorage.getItem(TAB_ORIGINALS) ?? "[]"));
  return Array.isArray(kept) ? kept.filter(isCopy) : [];
}

export function dropTabCopy(): void {
  tryTo(() => sessionStorage.removeItem(TAB_COPY));
}

/**
 * Keeps a copy at once, for a page that may be about to close, when there may be no time left for
 * the database. It goes there the next time that copies are read.
 */
export function keepLastMoment(copy: Copy, base: string | null): void {
  const keep = (all: Copy) =>
    tryTo(() => {
      localStorage.setItem(...lastMoment(all, base));
      return true;
    });
  // This store is small, and the words matter most. The database has the other images already.
  if (!keep(copy) && copy.images) keep({ ...copy, images: undefined });
}

/** The name and the words with which such a copy waits in the store. */
export function lastMoment(copy: Copy, base: string | null): [name: string, words: string] {
  return [LAST_MOMENT + copy.writer, JSON.stringify({ copy, base })];
}

export function dropLastMoment(writer: string): void {
  tryTo(() => localStorage.removeItem(LAST_MOMENT + writer));
}

/** The database has every image of a copy now. */
export function dropLeftOut(id: string): void {
  tryTo(() => localStorage.removeItem(LEFT_OUT + id));
}

/** With those that the database had no room for, but that the copy came with. */
function allImages({ id, images = [] }: Copy): readonly StoredImage[] {
  const others = leftOutOf(id).filter((each) => !images.some((image) => image.id === each.id));
  return [...images, ...others];
}

function leftOutOf(id: string): readonly StoredImage[] {
  const kept = tryTo((): unknown => JSON.parse(localStorage.getItem(LEFT_OUT + id) ?? "[]"));
  return Array.isArray(kept) ? kept.filter(isStored) : [];
}

/** Gives those that the database still refuses. They wait where they are, and hide no other copy. */
async function saveLastMoments(): Promise<readonly Copy[]> {
  const waiting: Copy[] = [];
  for (const key of tryTo(() => keysWith(LAST_MOMENT)) ?? []) {
    const kept = tryTo((): unknown => JSON.parse(localStorage.getItem(key) ?? "null"));
    if (!isRecord(kept) || !isCopy(kept.copy)) continue;
    const { copy } = kept;
    const base = typeof kept.base === "string" ? kept.base : null;
    const keep = (each: Copy) => keepCopy(each, base);
    try {
      // Without images it gets those of the copy before, which have room already.
      const { kept: there, leftOut } = copy.images
        ? await keepWhatFits(copy, keep)
        : { kept: await keep(copy), leftOut: [] };
      if (there.id !== copy.id && readTab() === copy.id) keepTab(there.id);
      localStorage.removeItem(key);
      // There is room for them where the whole copy was.
      const images = copy.images
        ? copy.images.filter(({ id }) => leftOut.includes(id))
        : leftOutOf(copy.id);
      if (images.length > 0) {
        tryTo(() => localStorage.setItem(LEFT_OUT + there.id, JSON.stringify(images)));
      }
    } catch {
      waiting.push({ ...copy, waiting: { base } });
    }
  }
  return waiting;
}

function keysWith(start: string): readonly string[] {
  return Object.keys(localStorage).filter((key) => key.startsWith(start));
}

function newestFirst(found: readonly unknown[]): readonly Copy[] {
  return found.filter(isCopy).sort((a, b) => b.savedAt - a.savedAt);
}

function parseCopy(text: string | null): Copy | null {
  const kept: unknown = JSON.parse(text ?? "null");
  return isCopy(kept) ? kept : null;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function isCopy(value: unknown): value is Copy {
  return (
    isRecord(value) &&
    Number.isFinite(value.savedAt) &&
    ["id", "title", "writer", "mark", "file"].every((name) => typeof value[name] === "string") &&
    ["string", "undefined"].includes(typeof value.inFile) &&
    (value.images === undefined || (Array.isArray(value.images) && value.images.every(isStored)))
  );
}

function isStored(value: unknown): value is StoredImage {
  return isRecord(value) && typeof value.id === "string" && typeof value.image === "string";
}

function tryTo<Result>(run: () => Result): Result | null {
  try {
    return run();
  } catch {
    return null;
  }
}

/** Does something with the copies as one step, which happens as a whole or not at all. */
async function inDatabase<Result>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => Promise<Result>,
): Promise<Result> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(COPIES, mode);
    const finished = new Promise<void>((resolve, reject) => {
      const fail = () => reject(transaction.error ?? new Error("The browser kept nothing"));
      transaction.addEventListener("complete", () => resolve());
      // A request that fails ends in this too, and only then is its reason known here.
      transaction.addEventListener("abort", fail);
    });
    const [result] = await Promise.all([run(transaction.objectStore(COPIES)), finished]);
    return result;
  } finally {
    database.close();
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    const late = setTimeout(() => reject(new Error("The browser doesn't answer")), PATIENCE);
    request.addEventListener("upgradeneeded", () => {
      request.result.createObjectStore(COPIES, { keyPath: "id" });
    });
    request.addEventListener("success", () => {
      clearTimeout(late);
      resolve(request.result);
    });
    request.addEventListener("error", () => {
      clearTimeout(late);
      reject(request.error ?? new Error("The browser has no database"));
    });
  });
}

function answer<Result>(request: IDBRequest<Result>): Promise<Result> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
  });
}
