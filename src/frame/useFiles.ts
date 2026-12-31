import { useRef, useState } from "react";
import { FIRST_PARTS, OUTLINE_PARTS, outlineOf, type OutlinePart } from "../model/outline.ts";
import { renameStory, type Story } from "../model/story.ts";
import { storyTitle } from "../model/titles.ts";
import type { Autosave, OpenedSteps } from "../state/autosave.ts";
import type { Copy } from "../storage/copies.ts";
import { count, note } from "../reports/reports.ts";
import type { EditLog } from "../state/editLog.ts";
import type { Screen } from "../storage/screens.ts";
import { keepList, readList } from "../storage/device.ts";
import { fileNameFor, titleFrom } from "../storage/fileNames.ts";
import { readStory, type Mistake } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";

export type FileMessage =
  | { readonly kind: "same"; readonly name: string }
  | { readonly kind: "unsaved" }
  | { readonly kind: "refused"; readonly from: Source; readonly reason: string }
  | {
      readonly kind: "mistakes";
      readonly from: Source;
      readonly mistakes: readonly Mistake[];
    };

type Source = "file" | "copy";

const SOURCES: Readonly<Record<Source, string>> = {
  file: "a file",
  copy: "its autosaved copy",
};

interface FilesOptions {
  readonly story: Story;
  readonly autosave: Autosave;
  readonly edits: EditLog;
  /** The name of the file that holds the story as it is now. */
  readonly inFile: string | null;
  /** Puts another story in place of this one, with what the author last looked at in it, if known. */
  readonly onOpen: (story: Story, screen: Screen | null, steps: OpenedSteps | null) => void;
  /** Takes what a screen reader is told. */
  readonly onSay: (words: string) => void;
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
export function useFiles({ story, autosave, edits, inFile, onOpen, onSay }: FilesOptions) {
  const [message, setMessage] = useState<FileMessage | null>(null);
  /** The opening that was begun last. One before it, or one that was given up, opens nothing. */
  const opening = useRef(0);

  /** Gives what a page can know of it: the browser has the file, or that it couldn’t be made. */
  function save(): string | null {
    const name = fileNameFor(story.title);
    try {
      download(name, writeStory(story));
    } catch {
      note("A story couldn’t be saved to a file");
      autosave.notInFile();
      setMessage({ kind: "unsaved" });
      return null;
    }
    autosave.inFile(story, name);
    setMessage(null);
    const words = `${name} was handed to the browser to download.`;
    onSay(words);
    return words;
  }

  function notOpened(from: Source) {
    note("A story couldn’t be opened");
    edits.settle();
    autosave.did(`A story couldn’t be opened from ${SOURCES[from]}.`, { isDone: false });
  }

  /** Only once the whole text is read and checked does the story change. */
  async function open(
    { file, images }: Pick<Copy, "file" | "images">,
    from: Source,
    screen: Screen | null,
    begin: (story: Story, steps: OpenedSteps | null, isWhole: boolean) => Story,
    /** What could be undone in it before, which a file never says. */
    stepsBefore: (story: Story) => Promise<OpenedSteps | null> = () => Promise.resolve(null),
  ) {
    opening.current += 1;
    const own = opening.current;
    const read = readStory(file, images);
    if (!read.ok) {
      notOpened(from);
      setMessage({ kind: "refused", from, reason: read.message });
      return;
    }
    const { mistakes } = read;
    if (mistakes.length > 0) note("A story opened with mistakes");
    const steps = mistakes.length === 0 ? await stepsBefore(read.story) : null;
    if (own !== opening.current) return;
    // What was done to the story before belongs in its own list.
    edits.settle();
    const story = begin(read.story, steps, mistakes.length === 0);
    const lost = mistakes.length === 0 ? "" : " Parts of it couldn’t be read.";
    autosave.did(`“${storyTitle(story)}” was opened from ${SOURCES[from]}.${lost}`);
    onOpen(story, screen, steps);
    setMessage(mistakes.length === 0 ? null : { kind: "mistakes", from, mistakes });
  }

  return {
    message,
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
      onSay(`Exported ${name}`);
      count("export.markdown");
      return null;
    },
    closeMessage: () => setMessage(null),
    /** The author did something else before a story had opened. */
    giveUpOpening: () => {
      opening.current += 1;
    },
    save,
    /** Asks first when the file would be the same as the last one. */
    askToSave: () => {
      if (inFile === null) save();
      else setMessage({ kind: "same", name: inFile });
    },
    load: async (file: File) => {
      opening.current += 1;
      const own = opening.current;
      const text = file.size > MOST_BYTES ? "" : await file.text().catch(() => null);
      if (own !== opening.current) return;
      if (text === null) {
        const reason = "The browser can’t read this file.";
        notOpened("file");
        setMessage({ kind: "refused", from: "file", reason });
        return;
      }
      await open({ file: text }, "file", null, (found, _, isWhole) => {
        const titled = found.title.trim() === "" ? renameStory(found, titleFrom(file.name)) : found;
        autosave.begin(titled, isWhole ? { file: file.name } : {});
        return titled;
      });
    },
    openCopy: (copy: Copy) => {
      const begin = (found: Story, steps: OpenedSteps | null, isWhole: boolean) => {
        // The same story, which shares what didn't change with what it was before.
        const story = steps?.history.story ?? found;
        // A damaged copy stays as it is, and the story gets a new one.
        autosave.begin(story, isWhole ? { copy, ...(steps && { steps }) } : {});
        if (steps) edits.know(steps.history);
        return story;
      };
      void open(copy, "copy", autosave.screenOf(copy), begin, (found) =>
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
