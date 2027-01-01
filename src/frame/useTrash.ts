import { storyTitle } from "../model/titles.ts";
import { count } from "../reports/reports.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Book, Restored, TrashedBook } from "../state/shelf.ts";
import { listed } from "../ui/words.ts";

interface TrashOptions {
  readonly autosave: Autosave;
  /** What would be lost with the story that is open, in words. */
  readonly unfinished: () => readonly string[];
  /** The story that was open is in Trash, so another one has to take its place. */
  readonly onLeave: () => void;
}

/** What came of moving stories. `ids` are those that "Undo" brings back, or null when none went. */
export interface Moved {
  readonly words: string;
  readonly ids: readonly string[] | null;
}

export const stories = (number: number) =>
  number === 1 ? "1 story" : `${number.toLocaleString("en")} stories`;

const named = (title: string) => `“${storyTitle({ title })}”`;

export function restoredWords(title: string, came: Restored): string {
  if (came.how === "gone") return `${named(title)} isn’t in Trash any more.`;
  if (came.how === "refused")
    return `${named(title)} wasn’t restored, because the browser refuses. It is still in Trash.`;
  if (came.title === came.was) return `Restored ${named(title)}.`;
  return `Restored as ${named(came.title)}, because ${named(came.was)} is already in My Stories.`;
}

/** Moves stories to Trash and back, and empties it. */
export function useTrash({ autosave, unfinished, onLeave }: TrashOptions) {
  return {
    move: async (books: readonly Book[]): Promise<Moved> => {
      const what = books.length === 1 ? named(books[0].title) : stories(books.length);
      const hasOpen = books.some(({ isOpen }) => isOpen);
      const left = hasOpen ? unfinished() : [];
      if (left.length > 0) {
        const words = `Nothing was moved, because this would be lost: ${listed(left)}. Save or discard it first.`;
        return { words, ids: null };
      }
      const ids = await autosave.moveToTrash(books.map(({ id }) => id));
      if (!ids) {
        const words = `${what} can’t be moved to Trash, because the browser refuses to keep all of it.`;
        return { words, ids: null };
      }
      if (hasOpen) onLeave();
      count("stories.trash");
      return { words: `Moved ${what} to Trash.`, ids };
    },
    /** Brings back those that were moved together. */
    undo: async (ids: readonly string[]): Promise<string> => {
      const { books } = await autosave.inTrash();
      const said: string[] = [];
      for (const id of ids) {
        const title = books.find((book) => book.id === id)?.title ?? "";
        // One after another, since their titles depend on each other.
        // oxlint-disable-next-line eslint/no-await-in-loop
        const came = await autosave.restore(id, ids);
        const isPlain = came.how === "restored" && came.title === came.was;
        if (!isPlain || ids.length === 1) said.push(restoredWords(title, came));
      }
      return said.length > 0 ? said.join(" ") : `Restored ${stories(ids.length)}.`;
    },
    restore: async ({ id, title }: TrashedBook): Promise<string> =>
      restoredWords(title, await autosave.restore(id)),
    empty: (books: readonly TrashedBook[]) => autosave.emptyTrash(books.map(({ id }) => id)),
  };
}

export type TrashActions = ReturnType<typeof useTrash>;
