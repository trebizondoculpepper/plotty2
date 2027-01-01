import { useRef, useState } from "react";
import { sameName } from "../model/names.ts";
import type { Story } from "../model/story.ts";
import { freeTitle, storyTitle } from "../model/titles.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Book, Replacing } from "../state/shelf.ts";
import type { useFiles, Upload } from "./useFiles.ts";
import type { Opening, useMyStories } from "./useMyStories.ts";

interface UploadOptions {
  readonly autosave: Autosave;
  readonly files: Pick<ReturnType<typeof useFiles>, "upload" | "openCopy" | "watchOpening">;
  readonly myStories: Pick<ReturnType<typeof useMyStories>, "giveUp" | "openNext">;
  /** Puts it in the place of the story that is open, as a step that Undo takes back. */
  readonly onReplace: (story: Story) => void;
  /** Saves it as a version, and says so in these words. */
  readonly onSave: (story: Story, words: string) => Promise<boolean>;
}

/** A file whose title is in My Stories already. */
export interface Conflict {
  /** The title in the file. */
  readonly title: string;
  /** The title that it gets beside the others. */
  readonly numbered: string;
  /** The stories with that title. There can be none any more when it is asked again. */
  readonly books: readonly Book[];
  /** Everything in the file could be read, so that it can take the place of a story. */
  readonly isWhole: boolean;
  /** Why nothing was replaced, and a number that is new each time. */
  readonly failure: { readonly why: string; readonly number: number } | null;
}

interface Asked extends Conflict {
  readonly upload: Upload;
}

const CHANGED = "It changed in the meantime, for example in another tab.";

const WHY_NOT: Readonly<Record<Exclude<Replacing, "done"> | "gone", string>> = {
  gone: "It isn’t in this browser any more.",
  damaged: "Not all of it can be read. Open it first: Plotty then says what it could read.",
  changed: CHANGED,
  refused: "The browser refuses to keep the new version, for example because it is full.",
  "no safety copy":
    "The browser refuses to keep a copy of how it is now, for example because it is full.",
};

/** Adds a story file to this browser, and asks first when a story has its title already. */
export function useUpload({ autosave, files, myStories, onReplace, onSave }: UploadOptions) {
  const [asked, setAsked] = useState<Asked | null>(null);
  /** By now it can't be called off any more. */
  const isReplacing = useRef(false);
  const failures = useRef(0);

  async function look(upload: Upload, why: string | null) {
    const isLatest = files.watchOpening();
    const { books } = await autosave.shelf();
    if (!isLatest()) return;
    const { title } = upload.story;
    const same = books.filter((book) => sameName(book.title, title));
    if (same.length === 0 && why === null) {
      myStories.openNext(upload.add(null));
      return;
    }
    if (why !== null) failures.current += 1;
    setAsked({
      ...{ upload, title: storyTitle(upload.story), books: same, isWhole: upload.isWhole },
      numbered: freeTitle(
        title,
        books.map((book) => book.title),
      ),
      failure: why === null ? null : { why, number: failures.current },
    });
  }

  async function putInPlace(book: Book, story: Story): Promise<keyof typeof WHY_NOT | "done"> {
    if (book.isOpen) {
      // The question holds the page, but another tab can give the story a title.
      if (autosave.storyNow().title !== book.title) return "changed";
      const came = await autosave.keepBefore(book.id);
      if (came === "done") onReplace(story);
      return came;
    }
    const copy = await autosave.copyOf(book.id);
    if (!copy) return "gone";
    // The author decided about what it was then.
    if (copy.savedAt !== book.changedAt) return "changed";
    return autosave.replaceStored(copy, story, "A file took the place of the story.");
  }

  const over = ({ upload }: Asked, book: Book): Opening => ({
    title: storyTitle(upload.story),
    use: "file.replace",
    isSameStory: book.isOpen,
    open: async (isWanted) => {
      if (isReplacing.current || !isWanted()) return false;
      isReplacing.current = true;
      const { story } = upload;
      try {
        const came = await putInPlace(book, story);
        if (came !== "done") {
          await look(upload, WHY_NOT[came]);
          return false;
        }
      } finally {
        isReplacing.current = false;
      }
      setAsked(null);
      if (!book.isOpen) {
        const copy = await autosave.copyOf(book.id);
        // It says itself why it can't be opened.
        if (!copy || !(await files.openCopy(copy))) return true;
      }
      void onSave(
        story,
        `“${storyTitle(story)}” is as in the file now, as a new version. Undo brings back what was there before.`,
      );
      return true;
    },
  });

  return {
    asked,
    upload: async (file: File) => {
      // One that was chosen before and is still waiting must not open in place of this one.
      myStories.giveUp();
      setAsked(null);
      const upload = await files.upload(file);
      if (upload) await look(upload, null);
    },
    giveUp: () => {
      if (isReplacing.current) return;
      myStories.giveUp();
      setAsked(null);
    },
    keepBoth: () => {
      if (!asked || isReplacing.current) return;
      const next = asked.upload.add(asked.numbered);
      myStories.openNext({
        ...next,
        open: async (isWanted) => {
          const isOpen = await next.open(isWanted);
          if (isOpen) setAsked(null);
          return isOpen;
        },
      });
    },
    replace: (book: Book) => {
      if (asked && !isReplacing.current) myStories.openNext(over(asked, book));
    },
  };
}
