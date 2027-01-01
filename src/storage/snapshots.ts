/*
 * Earlier states of stories, which Plotty keeps by itself while the author writes, and thins out by
 * their age. What the author saved and the safety copies are in a database of their own, see
 * versions.ts, so nothing here can reach them. Nothing leaves the device.
 */
import { outdated } from "../model/thinning.ts";
import { isRecord, type Copy, type StoredImage } from "./copy.ts";
import { answer, inStore, type StoreName } from "./database.ts";

const SNAPSHOTS: StoreName = {
  database: "plotty-snapshots",
  store: "snapshots",
  key: "id",
  group: "story",
};

interface Snapshot extends Pick<Copy, "title" | "savedAt" | "file"> {
  /** Later ones of the same story come after it in the order of the alphabet. */
  readonly id: string;
  /** The id of the copy that the story has. */
  readonly story: string;
  /** The rows with its images. Each is there once for a story, however many states show it. */
  readonly images: readonly string[];
}

/** It says no story, so that only the states are found by theirs. */
interface ImageRow {
  readonly id: string;
  readonly picture: string;
  readonly image: string;
}

/**
 * Keeps the state in this copy, unless it is there already, and then lets go of what has served. None
 * goes before the new one is really there. Throws when the browser refuses it.
 */
export async function keepSnapshot(copy: Copy, now: number): Promise<void> {
  const key = await add(copy);
  if (key === null) return;
  const isThere = await inStore(SNAPSHOTS, "readonly", (store) => isSame(store, key, copy));
  if (!isThere) throw new Error("The browser kept something else");
  // The new one is there whatever comes of this, and the next one thins them out again.
  await thin(copy.id, now).catch(() => undefined);
}

/** When each state of a story is from, the oldest first. */
export const snapshotsIn = (
  story: string,
): Promise<readonly { readonly key: string; readonly at: number }[]> =>
  inStore(SNAPSHOTS, "readonly", async (store) =>
    (await keysOf(store, story)).map((key) => ({ key, at: timeOf(key) })),
  );

/** One state with its images, or null when it isn't there any more. An image that is gone is left out. */
export function snapshotWith(
  key: string,
): Promise<Required<Pick<Copy, "title" | "file" | "images">> | null> {
  return inStore(SNAPSHOTS, "readonly", async (store) => {
    const found: unknown = await answer(store.get(key));
    if (!isSnapshot(found)) return null;
    const rows = await Promise.all(found.images.map((id) => answer<unknown>(store.get(id))));
    const images = rows.filter(isImageRow).map(({ picture, image }) => ({ id: picture, image }));
    return { title: found.title, file: found.file, images };
  });
}

/** Deletes all states of these stories, with their images. */
export const deleteSnapshotsOf = (stories: readonly string[]): Promise<unknown> =>
  inStore(SNAPSHOTS, "readwrite", async (store) => {
    const keys = await Promise.all(stories.map((story) => keysOf(store, story)));
    const images = await Promise.all(stories.map((story) => imagesIn(store, story)));
    await Promise.all([...keys.flat(), ...images.flat()].map((key) => answer(store.delete(key))));
  });

/** Gives its id, or null when the last state is the same or another tab has kept this one. */
function add(copy: Copy): Promise<string | null> {
  const { id: story, mark, title, savedAt, file, images = [] } = copy;
  return inStore(SNAPSHOTS, "readwrite", async (store) => {
    const keys = await keysOf(store, story);
    const last = keys.at(-1);
    if (keys.some((key) => key.endsWith(`-${mark}`))) return null;
    if (last !== undefined && (await isSame(store, last, copy))) return null;
    const rows: string[] = [];
    for (const image of images) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- one after another in one transaction
      rows.push(await addImage(store, story, image));
    }
    const id = `${String(savedAt).padStart(15, "0")}-${story}-${mark}`;
    const snapshot: Snapshot = { id, story, title, savedAt, file, images: rows };
    await answer(store.put(snapshot));
    return id;
  });
}

const imagesOf = (story: string) => `image-${story}-`;

/** The ids of the images of a story, apart from those of another whose id begins with the same. */
async function imagesIn(store: IDBObjectStore, story: string): Promise<readonly string[]> {
  const start = imagesOf(story);
  const ids = (await answer(store.getAllKeys())).filter(
    (id) => typeof id === "string" && id.startsWith(start),
  );
  const rows = await Promise.all(ids.map((id) => answer<unknown>(store.get(id))));
  return rows
    .filter(isImageRow)
    .filter(({ id, picture }) => id.slice(start.length, id.lastIndexOf("-")) === picture)
    .map(({ id }) => id);
}

/** Keeps an image unless it is there, and gives the id of its row. */
async function addImage(store: IDBObjectStore, story: string, { id: picture, image }: StoredImage) {
  for (let number = 1; ; number++) {
    const id = `${imagesOf(story)}${picture}-${number}`;
    // oxlint-disable-next-line eslint/no-await-in-loop -- again only if the image was another once
    const there: unknown = await answer(store.get(id));
    if (isImageRow(there) && there.image === image) return id;
    if (there !== undefined) continue;
    const row: ImageRow = { id, picture, image };
    // oxlint-disable-next-line eslint/no-await-in-loop -- as above
    await answer(store.put(row));
    return id;
  }
}

/** The ids of the states of a story, the oldest first. */
async function keysOf(store: IDBObjectStore, story: string): Promise<readonly string[]> {
  const keys = await answer(store.index("story").getAllKeys(story));
  return keys.filter((key) => typeof key === "string");
}

async function isSame(
  store: IDBObjectStore,
  key: string,
  { file, images = [] }: Pick<Copy, "file" | "images">,
): Promise<boolean> {
  const there: unknown = await answer(store.get(key));
  if (!isSnapshot(there) || there.file !== file || there.images.length !== images.length)
    return false;
  const rows: readonly unknown[] = await Promise.all(
    there.images.map((id) => answer<unknown>(store.get(id))),
  );
  return rows.every(
    (row, i) => isImageRow(row) && row.picture === images[i].id && row.image === images[i].image,
  );
}

/** Deletes the states of this story that have served, and the images that none shows any more. */
function thin(story: string, now: number): Promise<void> {
  return inStore(SNAPSHOTS, "readwrite", async (store) => {
    const keys = await keysOf(store, story);
    const gone = new Set(outdated(keys.map(timeOf), now));
    const served = keys.filter((key) => gone.has(timeOf(key)));
    if (served.length === 0) return;
    await Promise.all(served.map((key) => answer(store.delete(key))));
    const images = await imagesIn(store, story);
    if (images.length === 0) return;
    const left: readonly unknown[] = await answer(store.index("story").getAll(story));
    // Something that can't be read may still show any of them.
    if (!left.every(isSnapshot)) return;
    const shown = new Set<IDBValidKey>(left.flatMap((snapshot) => snapshot.images));
    await Promise.all(images.filter((id) => !shown.has(id)).map((id) => answer(store.delete(id))));
  });
}

const timeOf = (key: string) => Number.parseInt(key, 10);

function isSnapshot(value: unknown): value is Snapshot {
  return (
    isRecord(value) &&
    Number.isFinite(value.savedAt) &&
    ["id", "story", "title", "file"].every((name) => typeof value[name] === "string") &&
    Array.isArray(value.images) &&
    value.images.every((id) => typeof id === "string")
  );
}

function isImageRow(value: unknown): value is ImageRow {
  return (
    isRecord(value) &&
    [value.id, value.picture, value.image].every((each) => typeof each === "string")
  );
}
