/*
 * The versions of stories that the author saved with "Save story", beside the copies in this browser.
 * No change, no autosave and no other version takes the place of one. Nothing here leaves the device.
 *
 * Among them are the safety copies that Plotty makes before it replaces a story. The author didn't
 * save those, so they never count as the last version. They are told by the beginning of their ids,
 * which comes before all numbers in the order of the alphabet.
 */
import { isStored, isRecord, type Copy } from "./copy.ts";
import { answer, inStore, type StoreName } from "./database.ts";

const VERSIONS: StoreName = {
  database: "plotty-versions",
  store: "versions",
  key: "id",
  group: "story",
};

export interface Version extends Pick<Copy, "title" | "savedAt" | "file"> {
  /** Later ones of the same story come after it in the order of the alphabet. */
  readonly id: string;
  /** The id of the copy that the story has. */
  readonly story: string;
  readonly images: NonNullable<Copy["images"]>;
}

/** Keeps a version, or gives the last one of this story when that is the same. */
export function keepVersion(
  next: Omit<Version, "id">,
): Promise<{ readonly version: Version; readonly isNew: boolean; readonly isFirst: boolean }> {
  return inStore(VERSIONS, "readwrite", async (store) => {
    const last = await lastOf(store, next.story);
    if (last && isSame(last, next)) return { version: last, isNew: false, isFirst: false };
    // The clock of the device can have been set back.
    const savedAt = Math.max(next.savedAt, (last?.savedAt ?? 0) + 1);
    const version = { ...next, savedAt, id: `${String(savedAt).padStart(15, "0")}-${next.story}` };
    // It never writes over one that is there.
    await answer(store.add(version));
    return { version, isNew: true, isFirst: last === null };
  });
}

const SAFETY = "(before)-";
const isSafety = ({ id }: Version) => id.startsWith(SAFETY);

/** Keeps a story as it is before something else takes its place. Throws unless it is really there. */
export async function keepSafetyCopy(of: Copy) {
  const { id, mark, title, savedAt, file, images = [] } = of;
  const copy: Version = {
    ...{ story: id, title, savedAt, file, images },
    // Two states can have the same time when the clock of the device was set back.
    id: `${SAFETY}${String(savedAt).padStart(15, "0")}-${id}-${mark}`,
  };
  await inStore(VERSIONS, "readwrite", (store) => answer(store.put(copy)));
  const there: unknown = await inStore(VERSIONS, "readonly", (store) => answer(store.get(copy.id)));
  if (!isVersion(there) || !isSame(there, copy)) throw new Error("The safety copy isn’t there");
}

/** When each version of a story is from, and whether the author saved it. The oldest come first. */
export function versionsIn(
  story: string,
): Promise<readonly { readonly key: string; readonly at: number; readonly isSafety: boolean }[]> {
  return inStore(VERSIONS, "readonly", async (store) => {
    const keys = await answer(store.index("story").getAllKeys(story));
    return keys.flatMap((key) => {
      const found = typeof key === "string" && /^(\(before\)-)?(\d+)-/u.exec(key);
      return found
        ? [{ key: found.input, at: Number(found[2]), isSafety: found[1] !== undefined }]
        : [];
    });
  });
}

/** One version, or null when it isn't there any more. */
export function versionWith(key: string): Promise<Version | null> {
  return inStore(VERSIONS, "readonly", async (store) => {
    const found: unknown = await answer(store.get(key));
    return isVersion(found) ? found : null;
  });
}

/** Deletes one version for good. Gives false when it is the only one, unless that may go too. */
export function deleteVersion(story: string, key: string, mayBeLast: boolean): Promise<boolean> {
  return inStore(VERSIONS, "readwrite", async (store) => {
    const keys = await answer(store.index("story").getAllKeys(story));
    if (!mayBeLast && !keys.some((other) => other !== key)) return false;
    await answer(store.delete(key));
    return true;
  });
}

/** Deletes all versions and safety copies of these stories. */
export function deleteVersionsOf(stories: readonly string[]): Promise<void> {
  return inStore(VERSIONS, "readwrite", async (store) => {
    const keys = await Promise.all(
      stories.map((story) => answer(store.index("story").getAllKeys(story))),
    );
    await Promise.all(keys.flat().map((key) => answer(store.delete(key))));
  });
}

/** The last version of one story, or null before the first. */
export const lastVersion = (story: string): Promise<Version | null> =>
  inStore(VERSIONS, "readonly", (store) => lastOf(store, story));

/** When the last version of each story was saved. */
export function versionTimes(): Promise<ReadonlyMap<string, number>> {
  return inStore(VERSIONS, "readonly", async (store) => {
    // The ids alone say it, and are in this order.
    const ids = await answer(store.getAllKeys());
    return new Map(
      ids.flatMap((id) => {
        const [, at, story] = (typeof id === "string" && /^(\d+)-(.+)$/su.exec(id)) || [];
        return story === undefined ? [] : [[story, Number(at)] as const];
      }),
    );
  });
}

/**
 * The last version of each story, apart from these stories, as copies to open. One that the author
 * never saved has its last safety copy.
 */
export function lastVersions(except: readonly string[]): Promise<readonly Copy[]> {
  return inStore(VERSIONS, "readonly", async (store) => {
    const stories = await storiesIn(store);
    const last = await Promise.all(
      stories.filter((story) => !except.includes(story)).map((story) => lastOf(store, story, true)),
    );
    return last.filter((version) => version !== null).map(asCopy);
  });
}

function asCopy(from: Version): Copy {
  const { id, story, title, savedAt, file, images } = from;
  return {
    ...{ id: story, title, savedAt, writer: "", mark: id, file, images },
    ...(!isSafety(from) && { version: { at: savedAt, isNow: true } }),
    isOnlyVersion: true,
  };
}

export function isSame(
  one: Pick<Version, "file" | "images">,
  other: Pick<Version, "file" | "images">,
): boolean {
  return (
    one.file === other.file &&
    one.images.length === other.images.length &&
    one.images.every(
      ({ id, image }, i) => id === other.images[i].id && image === other.images[i].image,
    )
  );
}

/** Something that isn't a version is left alone. */
async function lastOf(
  store: IDBObjectStore,
  story: string,
  orSafety = false,
): Promise<Version | null> {
  const found = await answer(store.index("story").openCursor(story, "prev"));
  const value: unknown = found?.value;
  return isVersion(value) && (orSafety || !isSafety(value)) ? value : null;
}

function storiesIn(store: IDBObjectStore): Promise<readonly string[]> {
  return new Promise((resolve, reject) => {
    const found: string[] = [];
    const request = store.index("story").openKeyCursor(null, "nextunique");
    request.addEventListener("success", () => {
      const cursor = request.result;
      if (!cursor) return resolve(found);
      if (typeof cursor.key === "string") found.push(cursor.key);
      cursor.continue();
    });
    request.addEventListener("error", () => reject(request.error ?? new Error("No answer")));
  });
}

function isVersion(value: unknown): value is Version {
  return (
    isRecord(value) &&
    Number.isFinite(value.savedAt) &&
    ["id", "story", "title", "file"].every((name) => typeof value[name] === "string") &&
    Array.isArray(value.images) &&
    value.images.every(isStored)
  );
}
