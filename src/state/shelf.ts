/** The stories in this browser as My Stories shows them, without what is in them. */
import { isSavedVersion, type Copy } from "../storage/copy.ts";

export interface Book {
  /** Of its copy. It stays the same when the title changes. */
  readonly id: string;
  /** As the author typed it, which can be nothing. */
  readonly title: string;
  readonly changedAt: number;
  /** The last version that the author saved, and whether the story is still the same. */
  readonly saved: { readonly at: number; readonly isNow: boolean } | null;
  /** It is the story that is open in this page. */
  readonly isOpen: boolean;
  /** Its last changes are only in this page. */
  readonly isOnlyHere: boolean;
}

/**
 * A story that isn't open. Only a version that the browser really has counts as saved, whatever the
 * copy says.
 */
export function bookOf(copy: Copy, versions: ReadonlyMap<string, number>): Book {
  const { id, title, savedAt, version } = copy;
  const at = versions.get(id);
  const isSame = isSavedVersion(version) && version.isNow && version.at === at;
  return {
    ...{ id, title, changedAt: savedAt, isOpen: false, isOnlyHere: false },
    saved: at === undefined ? null : { at, isNow: isSame },
  };
}

export const latestFirst = (books: readonly Book[]): readonly Book[] =>
  books.toSorted((a, b) => b.changedAt - a.changedAt);

/** What came of giving another title to a story that isn't open in this page. */
export type Renaming = "renamed" | "gone" | "damaged" | "changed" | "refused";

/** An earlier state of a story that the browser has. */
export interface Earlier {
  readonly key: string;
  readonly at: number;
  /** The author saved it, Plotty kept it by itself, or something else took its place then. */
  readonly kind: "saved" | "kept" | "before";
}

/** A story in Trash. */
export interface TrashedBook {
  readonly id: string;
  readonly title: string;
  /** When it went there. */
  readonly at: number;
}

/** What came of taking a story out of Trash. It can have got a number for its title. */
export type Restored =
  | { readonly how: "restored"; readonly was: string; readonly title: string }
  | { readonly how: "gone" }
  | { readonly how: "refused" };

/** What came of putting another story in the place of one that isn't open in this page. */
export type Replacing = "done" | "damaged" | "changed" | "refused" | "no safety copy";
