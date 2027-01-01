import { useId, useState } from "react";
import { NEEDS, OUTLINE_PARTS, type OutlinePart } from "../model/outline.ts";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { Dialog } from "../ui/Dialog.tsx";
import styles from "./SystemSettings.module.css";

interface ExportMarkdownProps {
  readonly story: Story;
  /** What the last outline showed. */
  readonly initial: readonly OutlinePart[];
  /** Makes the file. When it can't, it gives the reason, and the window stays. */
  readonly onExport: (parts: readonly OutlinePart[]) => string | null;
  readonly onClose: () => void;
}

/** Asks what the outline shows. */
export function ExportMarkdown({ story, initial, onExport, onClose }: ExportMarkdownProps) {
  const [parts, setParts] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const about = useId();
  const names: Readonly<Record<OutlinePart, string>> = {
    title: "Story title",
    chapters: `${divisionOf(story).One} headings`,
    scenes: "Scene headings",
    precis: "Synopsis and précis",
    text: "Written text",
    tags: "Tags, with what they mean at the end",
    notes: "Notes on passages",
    endnotes: "Notes as endnotes, one for each idea",
    jotter: "Jotter notes",
    unplaced: "Unplaced scenes, at the end",
  };

  function turn(part: OutlinePart) {
    setProblem(null);
    setParts(OUTLINE_PARTS.filter((each) => (each === part) !== parts.includes(each)));
  }

  return (
    <Dialog
      title="Export Markdown"
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const reason = onExport(parts);
              setProblem(reason);
              if (reason === null) onClose();
            }}
          >
            Export
          </button>
        </>
      }
    >
      <fieldset data-column className={styles.choice} aria-describedby={about}>
        <legend>What the outline shows</legend>
        {OUTLINE_PARTS.map((part) => {
          const needed = NEEDS[part];
          // It stays chosen meanwhile, and comes back with the other one.
          const isOff = needed !== undefined && !parts.includes(needed);
          return (
            <label key={part}>
              <input
                type="checkbox"
                disabled={isOff}
                checked={!isOff && parts.includes(part)}
                onChange={() => turn(part)}
              />
              {names[part]}
              {isOff && ` · with “${names[needed]}”`}
            </label>
          );
        })}
      </fieldset>
      <p id={about} className={styles.about}>
        A file to read or go on writing in elsewhere. What is empty is left out. It doesn’t replace
        “Download story”, since Plotty can’t open it again.
      </p>
      <p role="alert">{problem}</p>
    </Dialog>
  );
}
