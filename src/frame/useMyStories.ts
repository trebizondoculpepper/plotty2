import { useRef, useState } from "react";
import { storyTitle } from "../model/titles.ts";
import { count } from "../reports/reports.ts";
import type { Autosave } from "../state/autosave.ts";
import type { News } from "../state/notices.ts";
import type { Book, Renaming } from "../state/shelf.ts";
import type { Copy } from "../storage/copies.ts";

interface MyStoriesOptions {
  readonly autosave: Autosave;
  /** Gives the story that is open another title. */
  readonly onRename: (title: string) => void;
  /** Gives whether the story of a copy opened. */
  readonly onOpenCopy: (copy: Copy) => Promise<boolean>;
  /** What is being read for that isn't wanted any more. */
  readonly onGiveUp: () => void;
  readonly onDownloadCopy: (copy: Copy) => Promise<string | null>;
  readonly onDownload: () => string | null;
  readonly onTell: (news: News) => void;
  /** What the author has begun and not finished, in words. */
  readonly unfinished: () => readonly string[];
}

interface Asked {
  readonly book: Book;
  readonly unfinished: readonly string[];
}

const GONE = "It isn’t in this browser any more.";

const WHY_NOT: Readonly<Record<Exclude<Renaming, "renamed">, string>> = {
  gone: GONE,
  damaged: "Not all of it can be read. Open it first: Plotty then says what it could read.",
  changed: "It changed in another tab at the same moment. Try again.",
  refused: "The browser refuses to keep the new title, for example because it is full.",
};

/** Opens, renames and downloads the stories in this browser. */
export function useMyStories(options: MyStoriesOptions) {
  const { autosave, onRename, onOpenCopy, onDownloadCopy, onDownload, onTell } = options;
  const { unfinished, onGiveUp } = options;
  const [isOpen, setIsOpen] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  /** The opening that was begun last. One that was given up opens nothing. */
  const opening = useRef(0);

  /** Begins an opening. One that was begun before, and is still reading, opens nothing. */
  function begin(): number {
    opening.current += 1;
    onGiveUp();
    return opening.current;
  }

  function giveUp() {
    begin();
    setAsked(null);
  }

  function close() {
    giveUp();
    setIsOpen(false);
  }

  const failed = (title: string, why: string) =>
    onTell({ kind: "error", about: "my-stories", title, more: [why] });

  async function goTo(book: Book) {
    const own = begin();
    const copy = await autosave.copyOf(book.id);
    if (own !== opening.current) return;
    setAsked(null);
    if (!copy) return failed(`“${storyTitle(book)}” wasn’t opened.`, GONE);
    if (!(await onOpenCopy(copy))) return;
    count("story.open-copy");
    close();
  }

  /** Opens it only when nothing of the story that is open would be lost. */
  async function secureFirst(book: Book): Promise<boolean> {
    const own = begin();
    const isSafe = await autosave.secure();
    if (own !== opening.current) return isSafe;
    if (isSafe) await goTo(book);
    else setAsked({ book, unfinished: [] });
    return isSafe;
  }

  /** Saves a version, and then opens the other one unless the author gave that up. */
  async function saveFirst(book: Book, save: () => Promise<boolean>): Promise<boolean> {
    const own = begin();
    const isSaved = await save();
    return isSaved && own === opening.current && secureFirst(book);
  }

  return {
    isOpen,
    asked,
    show: () => setIsOpen(true),
    close,
    giveUp,
    goTo,
    secureFirst,
    saveFirst,
    open: (book: Book) => {
      if (book.isOpen) return close();
      const left = [
        ...unfinished(),
        ...autosave.leftBehind().map((title) => `“${title}”, which Undo or Redo leads to`),
      ];
      if (left.length > 0) setAsked({ book, unfinished: left });
      else void secureFirst(book);
    },
    rename: async (book: Book, title: string): Promise<string | null> => {
      const was = storyTitle(book);
      if (book.title === title) return null;
      let outcome: Renaming = "renamed";
      if (book.isOpen) onRename(title);
      else outcome = await autosave.rename(book.id, title);
      if (outcome !== "renamed") {
        failed(`“${was}” wasn’t renamed.`, WHY_NOT[outcome]);
        return null;
      }
      count("stories.rename");
      return `“${was}” is called “${title}” now.`;
    },
    download: async (book: Book): Promise<string | null> => {
      if (book.isOpen) return onDownload();
      const copy = await autosave.copyOf(book.id);
      if (copy) return onDownloadCopy(copy);
      failed(`“${storyTitle(book)}” wasn’t downloaded.`, GONE);
      return null;
    },
  };
}
