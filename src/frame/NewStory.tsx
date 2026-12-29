import { useEffect, useId, useState } from "react";
import type { Autosave } from "../state/autosave.ts";
import type { Template } from "../model/template.ts";
import type { Copy } from "../storage/copies.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { LoadButton } from "./Files.tsx";
import styles from "./NewStory.module.css";
import { TemplateChoice } from "./TemplateChoice.tsx";

interface NewStoryProps {
  readonly autosave: Autosave;
  readonly templates: readonly Template[];
  /** The browser has no story yet, so there is nothing to go back to. */
  readonly isFirst: boolean;
  /** The story that is open would be lost with the browser's copies. */
  readonly isUnsaved: boolean;
  /** Without a template the story is completely blank. */
  readonly onCreate: (title: string, template: Template | null) => void;
  readonly onOpenCopy: (copy: Copy) => void;
  readonly onLoad: (file: File) => void;
  readonly onSave: () => void;
  readonly onClose: () => void;
}

/** Asks for a name and makes a story, or opens one that is there already. */
export function NewStory({
  autosave,
  templates,
  isFirst,
  isUnsaved,
  onCreate,
  onOpenCopy,
  onLoad,
  onSave,
  onClose,
}: NewStoryProps) {
  const form = useId();
  const [template, setTemplate] = useState<Template | null>(null);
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
          onCreate(typeof title === "string" ? title.trim() : "", template);
        }}
      >
        <label>
          Name of the story
          <input type="text" name="title" autoComplete="off" />
        </label>
        <p>You can leave it empty, and change it at any time.</p>
        {templates.length > 0 ? (
          <TemplateChoice templates={templates} chosen={template} onChoose={setTemplate} />
        ) : (
          <p>The story starts completely blank, with one chapter and no scenes.</p>
        )}
      </form>
      {isUnsaved && (
        <div className={styles.unsaved}>
          <p>The story that is open has changes that aren’t saved to a file.</p>
          <button type="button" onClick={onSave}>
            Save story
          </button>
        </div>
      )}
      <h3>Or open one that you have</h3>
      <LoadButton onLoad={onLoad} />
      {copies.length > 0 && (
        <section aria-label="Autosaved in this browser">
          <h4>Autosaved in this browser</h4>
          <ul className={styles.copies}>
            {copies.map((copy) => {
              const title = copy.title.trim() === "" ? "Untitled" : copy.title;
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

/** As in "28 Dec, 16:15". */
function timeOf(savedAt: number): string {
  return new Date(savedAt).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
