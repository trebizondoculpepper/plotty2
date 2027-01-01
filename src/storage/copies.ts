/*
 * The copies of stories that this browser keeps by itself. Each is a story file as text, so that
 * it is checked like any other file when it comes back. Nothing here leaves the device.
 */
import { newId } from "../model/id.ts";
import {
  COPIES,
  isCopy,
  isRecord,
  isStored,
  LEFT_OUT,
  newestFirst,
  tryTo,
  usable,
  type Copy,
  type StoredImage,
} from "./copy.ts";
import { answer, inStore } from "./database.ts";
import { deleteOlder, readOlder } from "./olderCopies.ts";
import { keepSaves, sharedSaves } from "./saves.ts";
import { putInTrash, takeFromTrash, trashedAs } from "./trash.ts";
import { moveLastUndo } from "./undo.ts";

export type { Copy } from "./copy.ts";

/** In the store of this tab: the id of its copy, and the copy itself if only the tab keeps it. */
const TAB = "plotty.tab";
const TAB_COPY = "plotty.tab-copy";
/** The copies of only this tab that couldn't be opened whole, which a new one would replace. */
const TAB_ORIGINALS = "plotty.tab-originals";
/** In the store of all tabs: what a page still had to save when it closed. */
const LAST_MOMENT = "plotty.last-moment.";

/**
 * Every copy in this browser, the newest first, also those that couldn't be brought in from where
 * older versions of Plotty kept them. Something that isn't one is left alone.
 */
export async function readCopies(): Promise<readonly Copy[]> {
  const waiting = await saveLastMoments();
  const older = await readOlder();
  const brought = await readBrought();
  const kept = [...older, ...brought.filter(({ id }) => !older.some((copy) => copy.id === id))];
  const others = kept
    .filter(({ id }) => !waiting.some((copy) => copy.id === id))
    .map((copy): Copy => ({ ...copy, images: allImages(copy) }));
  tryTo(() => {
    for (const key of keysWith(LEFT_OUT)) {
      const isWanted = kept.some(({ id, from }) =>
        [id, from?.id].includes(key.slice(LEFT_OUT.length)),
      );
      if (!isWanted) localStorage.removeItem(key);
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

const readBrought = () =>
  inStore(COPIES, "readonly", async (store) => newestFirst(await answer(store.getAll())));

/**
 * Keeps a copy in place of the one it came from, whose mark is `base`. If another tab has written
 * there since, both are kept, and this one gets an id of its own. Gives the copy as it is kept.
 */
export function keepCopy(copy: Copy, base: string | null, ownId = newId([copy.id])): Promise<Copy> {
  return inStore(COPIES, "readwrite", async (store) => {
    const old: unknown = await answer(store.get(copy.id));
    const own = isCopy(old) && old.writer === copy.writer;
    // The same page has saved something later already.
    if (own && old.savedAt > copy.savedAt) return old;
    const free = old === undefined || own || (isCopy(old) && old.mark === base);
    // What was kept in a hurry has the words only.
    const images = copy.images ?? (isCopy(old) ? old.images : undefined);
    const whole = images ? { ...copy, images } : copy;
    // A page with an older version doesn't say where its copy came from.
    const from = copy.from ?? (free && isCopy(old) ? old.from : undefined);
    const kept = free ? { ...whole, ...(from && { from }) } : { ...whole, id: ownId };
    await answer(store.put(kept));
    return kept;
  });
}

/**
 * Keeps a copy in place of the one with this mark, or where none is when that is null. Gives null,
 * and keeps nothing, when something else is there by now.
 */
export function keepInPlace(copy: Copy, base: string | null): Promise<Copy | null> {
  return inStore(COPIES, "readwrite", async (store) => {
    const old: unknown = await answer(store.get(copy.id));
    const isIt = base === null ? old === undefined : isCopy(old) && old.mark === base;
    if (!isIt) return null;
    await answer(store.put(copy));
    return copy;
  });
}

/** Whether another page has written there since the copy with this mark was. */
export function isReplaced(id: string, mark: string): Promise<boolean> {
  return inStore(COPIES, "readonly", async (store) => {
    const there: unknown = await answer(store.get(id));
    return isCopy(there) && there.mark !== mark;
  });
}

/** Writes down that a file was made of a copy, which is the same copy afterwards. */
export function noteDownload(
  { id, mark }: Pick<Copy, "id" | "mark">,
  file: Required<Pick<Copy, "inFile" | "downloadedAt">>,
): Promise<void> {
  return inStore(COPIES, "readwrite", async (store) => {
    const old: unknown = await answer(store.get(id));
    if (isCopy(old) && old.mark === mark) await answer(store.put({ ...old, ...file }));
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

export function isFull(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

/** Deletes the copies with these ids, wherever they are, also what closed pages left of them. */
export async function deleteCopiesOf(ids: readonly string[]): Promise<void> {
  const ofTab = readTabCopy();
  if (ofTab && ids.includes(ofTab.id)) dropTabCopy();
  for (const key of keysWith(LAST_MOMENT)) {
    const kept = tryTo((): unknown => JSON.parse(localStorage.getItem(key) ?? "null"));
    if (isRecord(kept) && isCopy(kept.copy) && ids.includes(kept.copy.id))
      localStorage.removeItem(key);
  }
  const kept = (await readBrought()).filter(({ id }) => ids.includes(id));
  // These first, or they would come back when the others are gone and these aren't.
  await deleteOlder(
    ids,
    kept.flatMap(({ from }) => (from ? [from] : [])),
  );
  await inStore(COPIES, "readwrite", (store) =>
    Promise.all(ids.map((id) => answer(store.delete(id)))),
  );
  for (const id of ids) localStorage.removeItem(LEFT_OUT + id);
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
  return Array.isArray(kept) ? kept.filter(isCopy).map(usable) : [];
}

/** Takes those with these ids from the ones that were set aside, once they are kept elsewhere. */
export function dropTabOriginals(ids: readonly string[]): void {
  const left = readTabOriginals().filter(({ id }) => !ids.includes(id));
  tryTo(() => sessionStorage.setItem(TAB_ORIGINALS, JSON.stringify(left)));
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

/**
 * Once the words of a copy are in the database, this ends what these pages left waiting, which is
 * older. Of the images that the database had no room for, it keeps those that waited there.
 */
export function keepLeftOut(
  id: string,
  images: readonly StoredImage[],
  writers: readonly string[],
): void {
  const keys = [LEFT_OUT + id, ...writers.map((writer) => LAST_MOMENT + writer)];
  const waited = keys.map((key) => tryTo(() => localStorage.getItem(key)) ?? "");
  // There is room for them only once the others are gone.
  tryTo(() => {
    for (const key of keys) localStorage.removeItem(key);
  });
  const old = images.filter((image) =>
    waited.some((words) => words.includes(JSON.stringify(image))),
  );
  if (old.length > 0) tryTo(() => localStorage.setItem(LEFT_OUT + id, JSON.stringify(old)));
}

/** With those that the database had no room for, but that the copy came with. */
function allImages({ id, images = [], from }: Copy): readonly StoredImage[] {
  // One that wasn't brought in yet has them under the id that it had.
  const waiting = leftOutOf(id).length > 0 || !from ? leftOutOf(id) : leftOutOf(from.id);
  const others = waiting.filter((each) => !images.some((image) => image.id === each.id));
  return [...images, ...others];
}

function leftOutOf(id: string): readonly StoredImage[] {
  const kept = tryTo((): unknown => JSON.parse(localStorage.getItem(LEFT_OUT + id) ?? "[]"));
  return Array.isArray(kept) ? kept.filter(isStored) : [];
}

/** Gives those that the database still refuses. They wait where they are, and hide no other copy. */
async function saveLastMoments(): Promise<readonly Copy[]> {
  const waiting: Copy[] = [];
  const keys = tryTo(() => keysWith(LAST_MOMENT)) ?? [];
  const older = keys.length === 0 ? [] : await readOlder().catch(() => []);
  const brought = keys.length === 0 ? [] : await readBrought().catch(() => []);
  for (const key of keys) {
    const words = tryTo(() => localStorage.getItem(key));
    const kept = tryTo((): unknown => JSON.parse(words ?? "null"));
    if (!isRecord(kept) || !isCopy(kept.copy)) continue;
    const left = usable(kept.copy);
    const base = typeof kept.base === "string" ? kept.base : null;
    // The copy that it goes on from can still be where it was, and have the images.
    const before = older.find(
      ({ id, mark, from }) => mark === base && (id === left.id || from.id === left.id),
    );
    // Or it was brought in, perhaps under another id. Unless that has changed since, this is its
    // next version. Otherwise only the images are of use.
    const next = brought.find(({ from }) => from?.id === left.id && from.mark === base);
    const isNext = next?.mark === base;
    const images = left.images ?? before?.images ?? (isNext ? undefined : next?.images);
    const from = left.from ?? before?.from ?? next?.from;
    const copy = {
      ...left,
      // While it waits it must hide no other story either.
      ...(isNext ? { id: next.id } : before && { id: before.id }),
      ...(images && { images }),
      ...(from && { from }),
    };
    try {
      // What a page left that didn't know of Trash must not bring the story back, nor get lost.
      const trashed = await trashedAs(copy.id);
      const ownId = newId([copy.id]);
      if (trashed) await putInTrash([ownId], Date.now());
      const keep = (each: Copy) =>
        trashed?.isEmptied ? keepCopy({ ...each, id: ownId }, null) : keepCopy(each, base, ownId);
      // Without images it gets those of the copy before, which have room already.
      const { kept: there, leftOut } = copy.images
        ? await keepWhatFits(copy, keep)
        : { kept: await keep(copy), leftOut: [] };
      if (trashed && there.id !== ownId) await takeFromTrash(ownId);
      if (there.id !== left.id) {
        if (readTab() === left.id) keepTab(there.id);
        moveLastUndo(copy.writer, there.id);
        await sharedSaves(left.id, there.id, base)
          .then(({ past }) => keepSaves(past))
          .catch(() => undefined);
      }
      // The page can have left something newer there in the meantime.
      if (localStorage.getItem(key) === words) localStorage.removeItem(key);
      // There is room for them where the whole copy was.
      const without = copy.images
        ? copy.images.filter(({ id }) => leftOut.includes(id))
        : leftOutOf(left.id);
      if (without.length > 0) {
        tryTo(() => localStorage.setItem(LEFT_OUT + there.id, JSON.stringify(without)));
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

function parseCopy(text: string | null): Copy | null {
  const kept: unknown = JSON.parse(text ?? "null");
  return isCopy(kept) ? usable(kept) : null;
}
