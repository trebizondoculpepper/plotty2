import { useState } from "react";
import { renameStory, type Story } from "../model/story.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Copy } from "../storage/copies.ts";
import type { Screen } from "../storage/screens.ts";
import { fileNameFor, titleFrom } from "../storage/fileNames.ts";
import { readStory, type Mistake } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";

export type FileMessage =
  | { readonly kind: "same"; readonly name: string }
  | { readonly kind: "refused"; readonly from: Source; readonly reason: string }
  | {
      readonly kind: "mistakes";
      readonly from: Source;
      readonly mistakes: readonly Mistake[];
    };

type Source = "file" | "copy";

interface FilesOptions {
  readonly story: Story;
  readonly autosave: Autosave;
  /** The name of the file that holds the story as it is now. */
  readonly inFile: string | null;
  /** Puts another story in place of this one, with what the author last looked at in it, if known. */
  readonly onOpen: (story: Story, screen: Screen | null) => void;
}

/** Far more than any story, and little enough to read at once. */
const MOST_BYTES = 100_000_000;

/** Saving the story as a file, and opening another one from a file or a copy. */
export function useFiles({ story, autosave, inFile, onOpen }: FilesOptions) {
  const [message, setMessage] = useState<FileMessage | null>(null);

  function save() {
    const name = fileNameFor(story.title);
    download(name, writeStory(story));
    autosave.inFile(story, name);
    setMessage(null);
  }

  /** Only once the whole text is read and checked does the story change. */
  function open(
    text: string,
    from: Source,
    screen: Screen | null,
    begin: (story: Story, isWhole: boolean) => Story,
  ) {
    const read = readStory(text);
    if (!read.ok) {
      setMessage({ kind: "refused", from, reason: read.message });
      return;
    }
    const { mistakes } = read;
    onOpen(begin(read.story, mistakes.length === 0), screen);
    setMessage(mistakes.length === 0 ? null : { kind: "mistakes", from, mistakes });
  }

  return {
    message,
    closeMessage: () => setMessage(null),
    save,
    /** Asks first when the file would be the same as the last one. */
    askToSave: () => {
      if (inFile === null) save();
      else setMessage({ kind: "same", name: inFile });
    },
    load: async (file: File) => {
      const text = file.size > MOST_BYTES ? "" : await file.text().catch(() => null);
      if (text === null) {
        const reason = "The browser can’t read this file.";
        setMessage({ kind: "refused", from: "file", reason });
        return;
      }
      open(text, "file", null, (found, isWhole) => {
        const titled = found.title.trim() === "" ? renameStory(found, titleFrom(file.name)) : found;
        autosave.begin(titled, isWhole ? { file: file.name } : {});
        return titled;
      });
    },
    openCopy: (copy: Copy) => {
      open(copy.file, "copy", autosave.screenOf(copy), (found, isWhole) => {
        // A damaged copy stays as it is, and the story gets a new one.
        autosave.begin(found, isWhole ? { copy } : {});
        return found;
      });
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
