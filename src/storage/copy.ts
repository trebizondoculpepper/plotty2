/** What a copy of a story is, and how to tell whether something from the browser is one. */
import type { StoreName } from "./database.ts";
import type { StoredImage } from "./readStory.ts";

export type { StoredImage };

/**
 * One copy for each story, as it was last. Older versions of Plotty keep theirs somewhere else, see
 * olderCopies.ts.
 */
export const COPIES: StoreName = { database: "plotty-library", store: "copies", key: "id" };

/** In the store of all tabs, for a copy: images that the database had no room for. */
export const LEFT_OUT = "plotty.left-out.";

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
  /** When its last download was requested, or null if none was. Without it that isn't known. */
  readonly downloadedAt?: number | null;
  /** When the author last saved a version of the story, and whether it is still the same. */
  readonly version?: SavedVersion;
  /** Made from such a version, since the story has no other copy. */
  readonly isOnlyVersion?: true;
  /** For a copy that only a tab keeps: the mark of the copy in the browser that it goes on from. */
  readonly inBrowser?: string;
  /** The mark of the copy whose place it takes, by which its undo finds it. See undo.ts. */
  readonly before?: string;
  /** How many steps could be undone or redone. With fewer when it opens, some were lost. */
  readonly steps?: number;
  /** How many of them could be undone. The others could be redone. */
  readonly at?: number;
  /** How that goes on from what was kept of it when this copy was made. */
  readonly follows?: Follows;
  /** The older copy that it was brought in from, which is still where it was. See olderCopies.ts. */
  readonly from?: From;
  /** Only when the database refused it, and a page that closed left it: whose place it takes. */
  readonly waiting?: { readonly base: string | null };
}

/** A version that the author saved. See versions.ts. */
export interface SavedVersion {
  readonly at: number;
  /** The story is still as it was then. */
  readonly isNow: boolean;
  /** In a copy: how many steps of Redo lead to what was saved, or of Undo when it is below 0. */
  readonly away?: number;
}

/** One of the copies that older versions of Plotty kept, as it was then. */
export interface From {
  readonly id: string;
  readonly mark: string;
}

/** How the versions of a story go on from those that are kept in undo.ts. */
export interface Follows {
  /** The mark of the copy that the kept ones belong to. */
  readonly mark: string;
  /** The last kept version that this one comes from, or is. Below 0 if it comes from none. */
  readonly from: number;
  /** How many versions came after that one, up to this. */
  readonly more: number;
  /** The last kept version that can still be undone or redone. */
  readonly last: number;
}

export function newestFirst(found: readonly unknown[]): readonly Copy[] {
  return found
    .filter(isCopy)
    .map(usable)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

export function isCopy(value: unknown): value is Copy {
  return (
    isRecord(value) &&
    Number.isFinite(value.savedAt) &&
    ["id", "title", "writer", "mark", "file"].every((name) => typeof value[name] === "string") &&
    ["string", "undefined"].includes(typeof value.inFile) &&
    (value.from === undefined || isFrom(value.from)) &&
    (value.images === undefined || (Array.isArray(value.images) && value.images.every(isStored)))
  );
}

/** Without its place among the kept steps when that is damaged, which must not cost the story. */
export function usable({ follows, ...copy }: Copy): Copy {
  return isFollows(follows) ? { ...copy, follows } : copy;
}

export function isSavedVersion(value: unknown): value is SavedVersion {
  return isRecord(value) && Number.isFinite(value.at) && typeof value.isNow === "boolean";
}

function isFrom(value: unknown): value is From {
  return isRecord(value) && typeof value.id === "string" && typeof value.mark === "string";
}

function isFollows(value: unknown): value is Follows {
  return (
    isRecord(value) &&
    typeof value.mark === "string" &&
    [value.from, value.more, value.last].every(Number.isInteger) &&
    Number(value.from) >= -1 &&
    Number(value.more) >= 0 &&
    Number(value.last) >= Number(value.from)
  );
}

export function isStored(value: unknown): value is StoredImage {
  return isRecord(value) && typeof value.id === "string" && typeof value.image === "string";
}

export function tryTo<Result>(run: () => Result): Result | null {
  try {
    return run();
  } catch {
    return null;
  }
}
