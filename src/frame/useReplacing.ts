import { useRef } from "react";
import type { Story } from "../model/story.ts";
import { storyTitle } from "../model/titles.ts";
import type { Use } from "../reports/uses.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Book, Replacing } from "../state/shelf.ts";
import type { Copy } from "../storage/copies.ts";
import type { Opening } from "./useMyStories.ts";

interface ReplacingOptions {
  readonly autosave: Autosave;
  readonly onOpenCopy: (copy: Copy) => Promise<boolean>;
  /** Puts it in the place of the story that is open, as a step that Undo takes back. */
  readonly onReplace: (story: Story) => void;
}

interface Replacement {
  /** The story as the author saw it when deciding. */
  readonly book: Book;
  /** What takes its place. */
  readonly story: Story;
  /** What History says about it. */
  readonly words: string;
  readonly use: Use;
  /** Nothing was replaced, for this reason. */
  readonly onFailed: (why: string) => Promise<void>;
  /** It is there, and right after that the story opens. */
  readonly onReplaced?: () => void;
  readonly onOpened: () => void;
}

const WHY_NOT: Readonly<Record<Exclude<Replacing, "done"> | "gone", string>> = {
  gone: "It isn’t in this browser any more.",
  damaged: "Not all of it can be read. Open it first: Plotty then says what it could read.",
  changed: "It changed in the meantime, for example in another tab.",
  refused: "The browser refuses to keep the new version, for example because it is full.",
  "no safety copy":
    "The browser refuses to keep a copy of how it is now, for example because it is full.",
};

/** Puts something in the place of a story in this browser, after keeping how that is now. */
export function useReplacing({ autosave, onOpenCopy, onReplace }: ReplacingOptions) {
  /** By now it can't be called off any more. */
  const isBusy = useRef(false);

  async function put({ book, story, words }: Replacement): Promise<keyof typeof WHY_NOT | "done"> {
    if (book.isOpen) {
      // A window holds the page, but another tab can give the story a title.
      if (autosave.storyNow().title !== book.title) return "changed";
      const came = await autosave.keepBefore(book.id);
      if (came === "done") onReplace(story);
      return came;
    }
    const copy = await autosave.copyOf(book.id);
    if (!copy) return "gone";
    // The author decided about what it was then.
    if (copy.savedAt !== book.changedAt) return "changed";
    return autosave.replaceStored(copy, story, words);
  }

  return {
    isBusy: () => isBusy.current,
    /** How the story opens with what takes its place. */
    opening: (given: Replacement): Opening => ({
      title: storyTitle(given.story),
      use: given.use,
      isSameStory: given.book.isOpen,
      open: async (isWanted) => {
        if (isBusy.current || !isWanted()) return false;
        isBusy.current = true;
        try {
          const came = await put(given);
          if (came !== "done") {
            await given.onFailed(WHY_NOT[came]);
            return false;
          }
        } finally {
          isBusy.current = false;
        }
        given.onReplaced?.();
        if (!given.book.isOpen) {
          const copy = await autosave.copyOf(given.book.id);
          // It says itself why it can't be opened.
          if (!copy || !(await onOpenCopy(copy))) return true;
        }
        given.onOpened();
        return true;
      },
    }),
  };
}
