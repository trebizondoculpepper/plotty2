import { useEffect, useRef, useState } from "react";
import { storyTitle } from "../model/titles.ts";
import { count } from "../reports/reports.ts";
import type { Use } from "../reports/uses.ts";
import type { Autosave } from "../state/autosave.ts";
import type { News } from "../state/notices.ts";
import type { Book, Renaming } from "../state/shelf.ts";
import type { Copy } from "../storage/copies.ts";

interface MyStoriesOptions {
  readonly autosave: Autosave;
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

/** Another story that can take the place of the one that is open. */
export interface Opening {
  readonly title: string;
  readonly use: Use;
  /**
   * It takes the place of the one that is open as a step of Undo, so that one isn't lost. What could
   * be redone is.
   */
  readonly isSameStory?: boolean;
  /**
   * Gives whether it opened. Right before that it asks `isWanted`, which gives false when the author
   * gave it up in the meantime.
   */
  readonly open: (isWanted: () => boolean) => Promise<boolean>;
}

interface Asked {
  readonly next: Opening;
  readonly unfinished: readonly string[];
  /** All that the author was told would be lost by it, also in a question before this one. */
  readonly known: readonly string[];
}

export const leadsTo = (title: string) => `“${title}”, which Undo or Redo leads to`;
const redoLeadsTo = (title: string) => `“${title}”, which only Redo leads to`;

const GONE = "It isn’t in this browser any more.";

const WHY_NOT: Readonly<Record<Exclude<Renaming, "renamed">, string>> = {
  gone: GONE,
  damaged: "Not all of it can be read. Open it first: Plotty then says what it could read.",
  changed: "It changed in another tab at the same moment. Try again.",
  refused: "The browser refuses to keep the new title, for example because it is full.",
};

/** Opens, renames and downloads the stories in this browser. */
export function useMyStories(options: MyStoriesOptions) {
  const { autosave, onOpenCopy, onDownloadCopy, onDownload, onTell } = options;
  const { unfinished, onGiveUp } = options;
  const [isOpen, setIsOpen] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  /** The opening that was begun last. One that was given up opens nothing. */
  const opening = useRef(0);

  /** What would be lost when it opens, whatever becomes of the story that is open. */
  const allLeft = (next: Opening) => [
    ...unfinished(),
    ...(next.isSameStory
      ? autosave.leftAhead().map(redoLeadsTo)
      : autosave.leftBehind().map(leadsTo)),
  ];
  const latest = useRef(allLeft);
  useEffect(() => {
    latest.current = allLeft;
  });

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

  async function goTo(next: Opening) {
    const own = begin();
    const isWanted = () => {
      if (own !== opening.current) return false;
      setAsked(null);
      return true;
    };
    if (!(await next.open(isWanted))) return;
    count(next.use);
    close();
  }

  /** Opens it only when nothing of the story that is open would be lost. */
  async function secureFirst(next: Opening): Promise<boolean> {
    const own = begin();
    const isSafe = next.isSameStory === true || (await autosave.secure());
    if (own !== opening.current) return isSafe;
    // While that took, the last save of one from before can have failed, or the author went on.
    const known = asked?.known ?? [];
    const left = latest.current(next);
    if (!left.every((each) => known.includes(each)))
      setAsked({ next, known: left, unfinished: left });
    else if (isSafe) await goTo(next);
    else setAsked({ next, known, unfinished: [] });
    return isSafe;
  }

  /** Saves a version, and then opens the other one unless the author gave that up. */
  async function saveFirst(next: Opening, save: () => Promise<boolean>): Promise<boolean> {
    const own = begin();
    const isSaved = await save();
    return isSaved && own === opening.current && secureFirst(next);
  }

  /** Asks first when the author would lose something by it. */
  function openNext(next: Opening) {
    begin();
    const left = allLeft(next);
    if (left.length > 0) setAsked({ next, known: left, unfinished: left });
    else void secureFirst(next);
  }

  const fromShelf = (book: Book): Opening => ({
    title: storyTitle(book),
    use: "story.open-copy",
    open: async (isWanted) => {
      const copy = await autosave.copyOf(book.id);
      if (!isWanted()) return false;
      if (copy) return onOpenCopy(copy);
      failed(`“${storyTitle(book)}” wasn’t opened.`, GONE);
      return false;
    },
  });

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
      if (book.isOpen) close();
      else openNext(fromShelf(book));
    },
    /** For a story that isn't in this browser yet. */
    openNext,
    rename: async (book: Book, title: string): Promise<string | null> => {
      const was = storyTitle(book);
      if (book.title === title) return null;
      const outcome = await autosave.rename(book.id, title);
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
