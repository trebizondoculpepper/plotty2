import { useEffect, useId, useState } from "react";
import type { Autosave } from "../state/autosave.ts";
import type { Copy } from "../storage/copies.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { LoadButton } from "./Files.tsx";
import type { Example } from "../examples.ts";
import type { Template } from "../model/template.ts";
import { freeTitle } from "../model/titles.ts";
import styles from "./NewStory.module.css";
import { TemplateChoice, type Start } from "./TemplateChoice.tsx";

interface NewStoryProps {
  readonly autosave: Autosave;
  readonly templates: readonly Template[];
  readonly examples: readonly Example[];
  /** The browser has no story yet, so there is nothing to go back to. */
  readonly isFirst: boolean;
  /** The story that is open would be lost with the browser's copies. */
  readonly isUnsaved: boolean;
  /** What is chosen at first. */
  readonly initial: Start;
  readonly onCreate: (title: string, start: Start) => void;
  readonly onOpenCopy: (copy: Copy) => void;
  readonly onLoad: (file: File) => void;
  /** Says what came of it, or gives null when it failed. */
  readonly onDownload: () => string | null;
  readonly onClose: () => void;
}

/** Asks for a name and makes a story, or opens one that is there already. */
export function NewStory({
  autosave,
  templates,
  examples,
  isFirst,
  isUnsaved,
  initial,
  onCreate,
  onOpenCopy,
  onLoad,
  onDownload,
  onClose,
}: NewStoryProps) {
  const form = useId();
  const [saved, setSaved] = useState<string | null>(null);
  const [start, setStart] = useState<Start>(initial);
  const [copies, setCopies] = useState<readonly Copy[]>([]);
  useEffect(() => {
    let isOpen = true;
    void autosave.otherCopies().then((found) => {
      if (isOpen) setCopies(found);
    });
    return () => {
      isOpen = false;
    };
  }, [autosave]);
  const names = namesOf(copies);
  return (
    <Dialog
      title="New story"
      onClose={onClose}
      buttons={
        <>
          {!isFirst && (
            <button type="button" onClick={onClose}>
              Cancel
            </button>
          )}
          <button type="submit" form={form} className={styles.create}>
            Create story
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const title = new FormData(event.currentTarget).get("title");
          onCreate(typeof title === "string" ? title.trim() : "", start);
        }}
      >
        <label>
          Name of the story
          <input type="text" name="title" autoComplete="off" />
        </label>
        <p>You can leave it empty, and change it at any time. “Save story” asks for one.</p>
        <TemplateChoice
          templates={templates}
          examples={examples}
          chosen={start}
          onChoose={setStart}
          isWanted={initial !== null}
        />
      </form>
      {/* The button stays, since it has the focus. */}
      {(isUnsaved || saved !== null) && (
        <div className={styles.unsaved}>
          {isUnsaved && <p>The story that is open has changes that you haven’t downloaded.</p>}
          <output>{!isUnsaved && saved !== null && <p>{saved}</p>}</output>
          <button type="button" onClick={() => setSaved(onDownload())}>
            Download story
          </button>
        </div>
      )}
      <h3>Or open one that you have</h3>
      <LoadButton onLoad={onLoad} />
      {copies.length > 0 && (
        <section aria-label="My Stories in this browser">
          <h4>My Stories in this browser</h4>
          <ul className={styles.copies}>
            {copies.map((copy, i) => {
              const title = names[i];
              return (
                <li key={copy.id}>
                  <span>
                    <strong>{title}</strong>
                    <br />
                    {timeOf(copy.savedAt)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Open ${title}, ${timeOf(copy.savedAt)}`}
                    onClick={() => onOpenCopy(copy)}
                  >
                    Open
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </Dialog>
  );
}

/** Their titles, with numbers for those that have none. */
function namesOf(copies: readonly Copy[]): readonly string[] {
  const names = copies.map(({ title }) => title);
  for (const [i, { title }] of copies.entries()) {
    if (title.trim() === "") names[i] = freeTitle("Untitled", names);
  }
  return names;
}

/** As in "28 Dec, 16:15". */
function timeOf(savedAt: number): string {
  return new Date(savedAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
