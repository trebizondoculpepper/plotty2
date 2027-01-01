import { useRef, useState } from "react";
import { FIRST_PARTS, OUTLINE_PARTS, outlineOf, type OutlinePart } from "../model/outline.ts";
import { renameStory, type Story } from "../model/story.ts";
import { freeTitle, storyTitle } from "../model/titles.ts";
import type { Autosave, OpenedSteps } from "../state/autosave.ts";
import type { Copy } from "../storage/copies.ts";
import { detailsOf, type Failure } from "../reports/details.ts";
import { count, note } from "../reports/reports.ts";
import type { Opening } from "./useMyStories.ts";
import type { EditLog } from "../state/editLog.ts";
import type { News } from "../state/notices.ts";
import type { Screen } from "../storage/screens.ts";
import { keepList, readList } from "../storage/device.ts";
import { fileNameFor, titleFrom } from "../storage/fileNames.ts";
import { readStory } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";

type Source = "file" | "copy";

const SOURCES: Readonly<Record<Source, string>> = {
  file: "a file",
  copy: "its autosaved copy",
};

const OPERATIONS = { file: "open a file", copy: "open an autosaved copy" } as const;

interface FilesOptions {
  readonly story: Story;
  readonly autosave: Autosave;
  readonly edits: EditLog;
  /** The name of the file that holds the story as it is now. */
  readonly inFile: string | null;
  /** Puts another story in place of this one, with what the author last looked at in it, if known. */
  readonly onOpen: (story: Story, screen: Screen | null, steps: OpenedSteps | null) => void;
  /** Takes what there is to tell the author. */
  readonly onTell: (news: News) => void;
  /** Something that failed before works now, so nobody has to be told of it any more. */
  readonly onSettled: (about: string) => void;
}

/** A file that was read, and is a story. */
export interface Upload {
  /** It has a title in any case. */
  readonly story: Story;
  /** Everything in the file could be read. */
  readonly isWhole: boolean;
  /** How it opens as another story, if need be with a number that makes its title a new one. */
  readonly add: (numbered: string | null) => Opening;
}

/** The name of the choices for the outline on this device. */
const OUTLINE = "outline";

/** What the last outline showed, or the first choices when that isn't known. */
export function lastParts(): readonly OutlinePart[] {
  const kept = readList(OUTLINE);
  const known = OUTLINE_PARTS.filter((part) => kept.includes(part));
  return known.length > 0 && known.length === kept.length ? known : FIRST_PARTS;
}

/** Far more than any story, and little enough to read at once. */
const MOST_BYTES = 100_000_000;

/** Saving the story as a file, and opening another one from a file or a copy. */
export function useFiles(options: FilesOptions) {
  const { story, autosave, edits, inFile, onOpen, onTell, onSettled } = options;
  /** The name of the file that would be the same as a new one, while the author is asked. */
  const [sameAs, setSameAs] = useState<string | null>(null);
  /** The opening that was begun last. One before it, or one that was given up, opens nothing. */
  const opening = useRef(0);
  const uploads = useRef(0);

  /** Gives what a page can know of it: the browser has the file, or that it couldn’t be made. */
  function save(): string | null {
    const name = fileNameFor(story.title);
    try {
      download(name, writeStory(story));
    } catch (error) {
      note("A story couldn’t be saved to a file");
      const details = detailsOf({ operation: "save to a file", error });
      autosave.notInFile(details);
      setSameAs(null);
      onTell({
        kind: "error",
        about: "save",
        title: "The download couldn’t start.",
        more: ["The browser couldn’t make the file. Your story is still open, as it was."],
        details,
      });
      return null;
    }
    autosave.inFile(story, name);
    setSameAs(null);
    const words = `${name} was handed to the browser to download.`;
    onTell({ kind: "notice", about: "save", title: words });
    return words;
  }

  function notOpened(from: Source, why: string, reason: Failure["reason"]) {
    note("A story couldn’t be opened");
    edits.settle();
    const details = detailsOf({ operation: OPERATIONS[from], reason });
    autosave.did(`A story couldn’t be opened from ${SOURCES[from]}.`, { isDone: false, details });
    onTell({
      kind: "error",
      about: "open",
      title: `The ${from} wasn’t opened.`,
      more: [why, "Your story is as it was."],
      details,
    });
  }

  /** Gives the story in a text that is a story, and else says why it isn't. */
  function check({ file, images }: Pick<Copy, "file" | "images">, from: Source) {
    const read = readStory(file, images);
    if (read.ok) return read;
    notOpened(from, read.message, read.reason);
    return null;
  }

  /** Puts a story that was read and checked in place of this one. Gives whether it did. */
  async function open(
    read: NonNullable<ReturnType<typeof check>>,
    from: Source,
    screen: Screen | null,
    begin: (story: Story, steps: OpenedSteps | null, isWhole: boolean) => Story,
    /** What could be undone in it before, which a file never says. */
    stepsBefore: (story: Story) => Promise<OpenedSteps | null> = () => Promise.resolve(null),
    /** What a message about mistakes says too. */
    also: readonly string[] = [],
  ): Promise<boolean> {
    opening.current += 1;
    const own = opening.current;
    const { mistakes } = read;
    if (mistakes.length > 0) note("A story opened with mistakes");
    const steps = mistakes.length === 0 ? await stepsBefore(read.story) : null;
    if (own !== opening.current) return false;
    // What was done to the story before belongs in its own list.
    edits.settle();
    const story = begin(read.story, steps, mistakes.length === 0);
    const lost = mistakes.length === 0 ? "" : " Parts of it couldn’t be read.";
    autosave.did(`“${storyTitle(story)}” was opened from ${SOURCES[from]}.${lost}`);
    onOpen(story, screen, steps);
    if (mistakes.length === 0) {
      onSettled("open");
      // The page looks the same to who can't see it.
      if (from === "copy") {
        onTell({ kind: "notice", about: "open", title: `“${storyTitle(story)}” is open.` });
      }
    } else {
      const many = mistakes.length.toLocaleString("en");
      const things = mistakes.length === 1 ? "thing" : "things";
      const were = mistakes.length === 1 ? "wasn’t" : "weren’t";
      onTell({
        kind: "error",
        about: "open",
        title: `The story opened, but ${many} ${things} in the ${from} ${were} right.`,
        more: [...also, `The ${from} itself is as it was.`],
        mistakes,
      });
    }
    return true;
  }

  return {
    sameAs,
    /** Gives the reason when there is no file. Only then are the choices not remembered. */
    exportOutline: (parts: readonly OutlinePart[]) => {
      const outline = outlineOf(story, parts);
      if (outline === "") return "There is nothing to export with these choices.";
      const name = fileNameFor(story.title, ".md");
      try {
        download(name, outline);
      } catch {
        return "The browser couldn’t make the file.";
      }
      keepList(OUTLINE, parts);
      onTell({ kind: "notice", about: "export", title: `Exported ${name}` });
      count("export.markdown");
      return null;
    },
    closeQuestion: () => setSameAs(null),
    /** The author did something else before a story had opened. */
    giveUpOpening: () => {
      opening.current += 1;
    },
    save,
    /** Asks first when the file would be the same as the last one. */
    askToSave: () => {
      if (inFile === null) save();
      else setSameAs(inFile);
    },
    /** Gives what tells whether nothing else began to open since. */
    watchOpening: () => {
      const own = opening.current;
      return () => own === opening.current;
    },
    /** Reads a file. Gives null when it isn't a story, which was told then. */
    upload: async (file: File): Promise<Upload | null> => {
      opening.current += 1;
      uploads.current += 1;
      const own = opening.current;
      const upload = uploads.current;
      const text = file.size > MOST_BYTES ? "" : await file.text().catch(() => null);
      if (own !== opening.current) return null;
      if (text === null) {
        notOpened("file", "The browser can’t read this file.", "file-unreadable");
        return null;
      }
      const read = check({ file: text }, "file");
      if (!read) return null;
      const { story: found } = read;
      const titled = found.title.trim() === "" ? renameStory(found, titleFrom(file.name)) : found;
      const isWhole = read.mistakes.length === 0;
      const add = (numbered: string | null): Opening => ({
        title: numbered ?? storyTitle(titled),
        use: "file.load",
        open: async (isWanted) => {
          // Another tab can have taken that number since.
          const books = numbered === null ? [] : (await autosave.shelf()).books;
          if (!isWanted()) return false;
          const title = freeTitle(
            titled.title,
            books.map((book) => book.title),
          );
          const added = title === titled.title ? titled : renameStory(titled, title);
          const why = `because “${titled.title.trim()}” is already in My Stories.`;
          const begin = () => {
            // With another title it isn't what the file has.
            autosave.begin(added, isWhole && added === titled ? { file: file.name } : {});
            return added;
          };
          const also = added === titled ? [] : [`It is called “${title}”, ${why}`];
          const isOpen = await open(read, "file", null, begin, undefined, also);
          // With mistakes, what was wrong is told in place of this.
          if (!isOpen || read.mistakes.length > 0) return isOpen;
          // The story is there already. This can take a moment longer.
          void autosave.isInBrowser().then((isAdded) => {
            // What came of a later file matters more by now.
            if (upload !== uploads.current) return;
            const words = isAdded ? "was added to My Stories and is open." : "is open.";
            const isNumbered = isAdded && added !== titled;
            onTell({
              kind: "notice",
              about: "open",
              title: isNumbered ? `Added as “${title}”, ${why}` : `“${title}” ${words}`,
              at: { story: added },
            });
          });
          return true;
        },
      });
      return { story: titled, isWhole, add };
    },
    /** For a story in this browser that isn't open. */
    downloadCopy: async (copy: Copy): Promise<string | null> => {
      const read = readStory(copy.file, copy.images);
      const isWhole = read.ok && read.mistakes.length === 0;
      const name = fileNameFor(copy.title);
      try {
        // A file of it would lack what can't be read, and nobody would be told.
        if (!isWhole) throw new Error("It isn't whole");
        download(name, writeStory(read.story));
      } catch (error) {
        onTell({
          kind: "error",
          about: "save",
          title: `“${storyTitle(copy)}” wasn’t downloaded.`,
          more: [
            isWhole
              ? "The browser couldn’t make the file."
              : "Not all of it can be read. Open it first: Plotty then says what it could read.",
          ],
          details: detailsOf({ operation: "save to a file", ...(isWhole && { error }) }),
        });
        return null;
      }
      await autosave.copyInFile(copy, name);
      return `${name} was handed to the browser to download.`;
    },
    openCopy: (copy: Copy): Promise<boolean> => {
      const begin = (found: Story, steps: OpenedSteps | null, isWhole: boolean) => {
        // The same story, which shares what didn't change with what it was before.
        const story = steps?.history.story ?? found;
        // A damaged copy stays as it is, and the story gets a new one.
        autosave.begin(story, isWhole ? { copy, ...(steps && { steps }) } : {});
        if (steps) edits.know(steps.history);
        return story;
      };
      const read = check(copy, "copy");
      if (!read) return Promise.resolve(false);
      return open(read, "copy", autosave.screenOf(copy), begin, (found) =>
        autosave.stepsBefore(copy, found),
      );
    },
  };
}

function download(name: string, text: string): void {
  // Named as plain text, some browsers would put .txt behind the name.
  const address = URL.createObjectURL(new Blob([text], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.click();
  // The browser needs the address until the download has begun.
  setTimeout(() => URL.revokeObjectURL(address), 60_000);
}
