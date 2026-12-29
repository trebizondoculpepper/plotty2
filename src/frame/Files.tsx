import { useRef, useState } from "react";
import { renameStory, type Story } from "../model/story.ts";
import type { Autosave } from "../state/autosave.ts";
import { fileNameFor, titleFrom } from "../storage/fileNames.ts";
import { readStory, type Mistake } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";
import { Dialog } from "../ui/Dialog.tsx";
import styles from "./Files.module.css";

interface FileButtonsProps {
  readonly story: Story;
  readonly autosave: Autosave;
  /** The name of the file that holds the story as it is now. */
  readonly inFile: string | null;
  readonly onLoad: (story: Story) => void;
}

type Message =
  | { readonly kind: "same"; readonly name: string }
  | { readonly kind: "refused"; readonly reason: string }
  | { readonly kind: "mistakes"; readonly mistakes: readonly Mistake[] };

/** Far more than any story, and little enough to read at once. */
const MOST_BYTES = 100_000_000;

/** Saving the story as a file, and loading one in its place. */
export function FileButtons({ story, autosave, inFile, onLoad }: FileButtonsProps) {
  const chooser = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const close = () => setMessage(null);

  function save() {
    const name = fileNameFor(story.title);
    download(name, writeStory(story));
    autosave.inFile(story, name);
    close();
  }

  async function load(file: File) {
    const text = file.size > MOST_BYTES ? "" : await file.text().catch(() => null);
    if (text === null) {
      setMessage({ kind: "refused", reason: "The browser can’t read this file." });
      return;
    }
    const read = readStory(text);
    if (!read.ok) {
      setMessage({ kind: "refused", reason: read.message });
      return;
    }
    const { story: found, mistakes } = read;
    const titled = found.title.trim() === "" ? renameStory(found, titleFrom(file.name)) : found;
    autosave.begin(titled, mistakes.length === 0 ? file.name : null);
    onLoad(titled);
    setMessage(mistakes.length === 0 ? null : { kind: "mistakes", mistakes });
  }

  return (
    <div className={styles.buttons}>
      <button type="button" onClick={() => chooser.current?.click()}>
        Load story
      </button>
      <button
        type="button"
        onClick={() => (inFile === null ? save() : setMessage({ kind: "same", name: inFile }))}
      >
        Save story
      </button>
      {/* Any file can be chosen, since phones take the ending .ts for that of a film. */}
      <input
        ref={chooser}
        type="file"
        hidden
        aria-label="Story file"
        onChange={({ target }) => {
          const [file] = target.files ?? [];
          // Otherwise choosing the same file again would do nothing.
          target.value = "";
          if (file) void load(file);
        }}
      />
      {message?.kind === "same" && (
        <Dialog
          title="No changes since you last saved"
          onClose={close}
          buttons={
            <>
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button type="button" onClick={save}>
                Save anyway
              </button>
            </>
          }
        >
          <p>
            Nothing has changed since you last saved or loaded, so a new file would be identical to{" "}
            {message.name}.
          </p>
        </Dialog>
      )}
      {message?.kind === "refused" && (
        <Dialog
          title="The file wasn’t opened"
          onClose={close}
          buttons={
            <button type="button" onClick={close}>
              OK
            </button>
          }
        >
          <p>{message.reason}</p>
          <p>Your story is as it was.</p>
        </Dialog>
      )}
      {message?.kind === "mistakes" && (
        <Dialog
          title={`The story opened, but ${message.mistakes.length.toLocaleString("en")} ${
            message.mistakes.length === 1
              ? "thing in the file wasn’t"
              : "things in the file weren’t"
          } right.`}
          onClose={close}
          buttons={
            <button type="button" onClick={close}>
              OK
            </button>
          }
        >
          <ul className={styles.mistakes}>
            {message.mistakes.map(({ line, problem, result }, i) => (
              // The list never changes, and two mistakes can read the same.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={i}>
                Line {line}: {problem} {result}
              </li>
            ))}
          </ul>
          <p>The file itself is as it was.</p>
        </Dialog>
      )}
    </div>
  );
}

/** Whether a file has the story as it is now. */
export function FileState({ inFile }: Pick<FileButtonsProps, "inFile">) {
  return (
    <output className={styles.state}>
      {inFile === null ? "● Not saved to a file" : "✓ Saved to a file"}
    </output>
  );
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
