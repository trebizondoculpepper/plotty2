/*
 * Which stories are in Trash. Each stays where it is, with its versions and its steps, and a row here
 * says that it is in Trash. Once Trash was emptied the row stays, so that a page that
 * still has the story open can't bring it back.
 */
import { isRecord } from "./copy.ts";
import { answer, inStore, type StoreName } from "./database.ts";

const TRASH: StoreName = { database: "plotty-trash", store: "stories", key: "id" };

export interface Trashed {
  /** The id of the copy that the story has. */
  readonly id: string;
  /** When it went there. */
  readonly at: number;
  /** It was deleted for good. */
  readonly isEmptied: boolean;
}

/** All of them, by their ids. */
export const readTrash = (): Promise<ReadonlyMap<string, Trashed>> =>
  inStore(TRASH, "readonly", async (store) => {
    const rows: readonly unknown[] = await answer(store.getAll());
    return new Map(rows.filter(isTrashed).map((row) => [row.id, row]));
  });

export const trashedAs = (id: string): Promise<Trashed | null> =>
  inStore(TRASH, "readonly", async (store) => {
    const row: unknown = await answer(store.get(id));
    return isTrashed(row) ? row : null;
  });

/** Moves all of them there, or none. */
export const putInTrash = (ids: readonly string[], at: number): Promise<unknown> =>
  inStore(TRASH, "readwrite", (store) =>
    Promise.all(
      ids.map(async (id) => {
        const old: unknown = await answer(store.get(id));
        if (!isTrashed(old)) await answer(store.put({ id, at, isEmptied: false }));
      }),
    ),
  );

/** Takes one out again. Gives false when it isn't there, or was deleted for good. */
export const takeFromTrash = (id: string): Promise<boolean> =>
  inStore(TRASH, "readwrite", async (store) => {
    const row: unknown = await answer(store.get(id));
    if (!isTrashed(row) || row.isEmptied) return false;
    await answer(store.delete(id));
    return true;
  });

/**
 * Marks those that are still there as deleted for good, or takes that back when `isEmptied` is false.
 * From then on nobody can restore them. Gives those that it marked.
 */
export const markEmptied = (ids: readonly string[], isEmptied = true): Promise<readonly string[]> =>
  inStore(TRASH, "readwrite", async (store) => {
    const rows = await Promise.all(ids.map((id) => answer<unknown>(store.get(id))));
    const marked = rows.filter(isTrashed);
    await Promise.all(marked.map((row) => answer(store.put({ ...row, isEmptied }))));
    return marked.map(({ id }) => id);
  });

const isTrashed = (value: unknown): value is Trashed =>
  isRecord(value) &&
  typeof value.id === "string" &&
  Number.isFinite(value.at) &&
  typeof value.isEmptied === "boolean";
