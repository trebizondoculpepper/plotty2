import { useRef, useState } from "react";
import { sameName } from "../model/names.ts";
import type { Story } from "../model/story.ts";
import { freeTitle, storyTitle } from "../model/titles.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Book } from "../state/shelf.ts";
import type { useFiles, Upload } from "./useFiles.ts";
import type { Opening, useMyStories } from "./useMyStories.ts";
import type { useReplacing } from "./useReplacing.ts";

interface UploadOptions {
  readonly autosave: Autosave;
  readonly files: Pick<ReturnType<typeof useFiles>, "upload" | "watchOpening">;
  readonly myStories: Pick<ReturnType<typeof useMyStories>, "giveUp" | "openNext">;
  readonly replacing: ReturnType<typeof useReplacing>;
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

/** Adds a story file to this browser, and asks first when a story has its title already. */
export function useUpload({ autosave, files, myStories, replacing, onSave }: UploadOptions) {
  const [asked, setAsked] = useState<Asked | null>(null);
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

  const over = ({ upload }: Asked, book: Book): Opening => {
    const { story } = upload;
    return replacing.opening({
      ...{ book, story, use: "file.replace" },
      words: "A file took the place of the story.",
      onFailed: (why) => look(upload, why),
      onReplaced: () => setAsked(null),
      onOpened: () =>
        void onSave(
          story,
          `“${storyTitle(story)}” is as in the file now, as a new version. Undo brings back what was there before.`,
        ),
    });
  };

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
      if (replacing.isBusy()) return;
      myStories.giveUp();
      setAsked(null);
    },
    keepBoth: () => {
      if (!asked || replacing.isBusy()) return;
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
      if (asked && !replacing.isBusy()) myStories.openNext(over(asked, book));
    },
  };
}
