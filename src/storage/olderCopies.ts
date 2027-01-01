/*
 * Older versions of Plotty kept the copies of the newest eight stories in a store of their own. They
 * are brought in from there and stay as they are, since a tab with such a version can still be open.
 * That is also why each opening looks for what was written there since.
 */
import { freeTitle } from "../model/titles.ts";
import { COPIES, LEFT_OUT, newestFirst, tryTo, type Copy, type From } from "./copy.ts";
import { answer, inStore, type StoreName } from "./database.ts";
import { readStory } from "./readStory.ts";
import { keepSaves, sharedSaves } from "./saves.ts";
import { keepUndo, readUndo, shareUndo } from "./undo.ts";
import { keepScreen, readScreen } from "./screens.ts";
import { writeStory } from "./writeStory.ts";

/** A copy that stays where it is, for now. */
export interface Skipped {
  readonly copy: Copy;
  /** Why it can't be read, or null when the browser refused to keep it in its new place. */
  readonly why: string | null;
}

const OLDER: StoreName = { database: "plotty", store: "copies", key: "id" };

/** Brings in what isn't there yet, the newest first. Gives what couldn't be brought in. */
export async function bringIn(): Promise<readonly Skipped[]> {
  const skipped: Skipped[] = [];
  const older = await readOlder();
  const coming = older.map(({ title }) => title);
  for (const { from, ...copy } of older) {
    let { id } = copy;
    const read = readStory(copy.file, copy.images);
    if (!read.ok) {
      skipped.push({ copy, why: read.message });
      continue;
    }
    // Writing it anew would lose what can't be read.
    const story = read.mistakes.length === 0 ? read.story : null;
    const named = (title: string): Copy => {
      if (!story || title === copy.title) return copy;
      // With another title it isn't as in its file any more.
      const { inFile: _, steps = 0, at = 0, ...rest } = copy;
      const file = writeStory({ ...story, title }, true);
      return { ...rest, title, file, steps: steps + 1, at: at + 1 };
    };
    let isNumbered = false;
    let replaced: string | null = null;
    try {
      // One after another, since the titles depend on those before.
      // oxlint-disable-next-line eslint/no-await-in-loop
      await inStore(COPIES, "readwrite", async (store) => {
        const there = newestFirst(await answer(store.getAll()));
        // Another tab can have done it in the meantime.
        if (isThere(from, there)) return;
        id = idFor(from, there);
        replaced = there.find((each) => each.id === id)?.mark ?? null;
        const others = there.filter((each) => each.id !== id).map(({ title }) => title);
        const kept = named(freeTitle(copy.title, others, coming));
        isNumbered = kept !== copy;
        await answer(store.put({ ...kept, id, from }));
      });
      // What it had come to by then belongs to it under its new id too.
      if (id !== from.id) {
        // oxlint-disable-next-line eslint/no-await-in-loop -- as above
        await sharedSaves(from.id, id, from.mark)
          .then(({ past }) => keepSaves(past))
          .catch(() => undefined);
        // oxlint-disable-next-line eslint/no-await-in-loop -- as above
        await shareUndo(from.id, id, from.mark, replaced).catch(() => undefined);
        const screen = readScreen(from.id);
        if (screen && !readScreen(id)) keepScreen(id, screen);
        // Pictures that the database had no room for wait elsewhere.
        const left = tryTo(() => localStorage.getItem(LEFT_OUT + from.id));
        if (left !== null) tryTo(() => localStorage.setItem(LEFT_OUT + id, left));
      }
      // The number is a step that Undo takes back, also when no other step is there.
      if (story && isNumbered) {
        const before = { ...copy, id };
        // oxlint-disable-next-line eslint/no-await-in-loop -- as above
        if (!(await readUndo(before, story, false))) {
          // oxlint-disable-next-line eslint/no-await-in-loop -- as above
          await keepUndo(before, { stories: [story], at: 0, entries: [] }, null).catch(() => null);
        }
      }
    } catch {
      skipped.push({ copy, why: null });
    }
  }
  return skipped;
}

/**
 * Those that aren't brought in, the newest first, each with the id that it gets then. None when they
 * can't be read, which must not hold up the others. The next opening looks again.
 */
export async function readOlder(): Promise<readonly (Copy & { readonly from: From })[]> {
  const older = await inStore(OLDER, "readonly", async (store) =>
    newestFirst(await answer(store.getAll())),
  ).catch(() => []);
  if (older.length === 0) return [];
  const there = await inStore(COPIES, "readonly", async (store) =>
    newestFirst(await answer(store.getAll())),
  );
  return older
    .filter((copy) => !isThere(copy, there))
    .map((copy) => ({
      ...copy,
      id: isInTheWay(copy, there) ? `${copy.id}-${copy.mark}` : idFor(copy, there),
      from: { id: copy.id, mark: copy.mark },
    }));
}

/** Deletes those that these copies came from, or would have come from. */
export async function deleteOlder(copies: readonly string[], from: readonly From[]): Promise<void> {
  const waiting = (await readOlder()).filter(({ id }) => copies.includes(id));
  const gone = [...from, ...waiting.map((copy) => copy.from)];
  if (gone.length === 0) return;
  await inStore(OLDER, "readwrite", async (store) => {
    const older = newestFirst(await answer(store.getAll()));
    const found = older.filter(({ id, mark }) =>
      gone.some((each) => each.id === id && each.mark === mark),
    );
    await Promise.all(found.map(({ id }) => answer(store.delete(id))));
  });
}

const isThere = ({ id, mark }: From, there: readonly Copy[]) =>
  there.some(({ from }) => from?.id === id && from.mark === mark);

/** One that can't be read never takes the place of one that was brought in. */
const isInTheWay = (copy: Copy, there: readonly Copy[]) =>
  there.some(({ id }) => id === idFor(copy, there)) && !readStory(copy.file, copy.images).ok;

/**
 * It takes the place of what was brought in from it before, unless that has changed since. Then both
 * stay.
 */
function idFor({ id, mark }: From, there: readonly Copy[]): string {
  const same = there.find((copy) => copy.from?.id === id && copy.from.mark === copy.mark);
  if (same) return same.id;
  return there.some((copy) => copy.id === id) ? `${id}-${mark}` : id;
}
