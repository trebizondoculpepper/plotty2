import { useEffect, useRef } from "react";
import { ideaPaint } from "../ui/paint.ts";
import type { PassageNote } from "../model/passages.ts";
import { NoteFields, type NoteActions } from "../ui/NoteFields.tsx";
import type { ViewProps } from "../view.ts";
import type { NoteChoice } from "../state/inspectors.ts";
import { usePartName } from "../ui/partName.ts";
import styles from "./Notes.module.css";

interface NotesProps extends Pick<ViewProps, "story" | "change">, NoteActions {
  readonly notes: readonly PassageNote[];
  readonly chosen: NoteChoice | null;
  readonly onChoose: (choice: NoteChoice) => void;
  readonly hint: string;
}

/** The notes on the passages of a scene. Each is an idea. */
export function Notes({ story, change, notes, chosen, onChoose, hint, ...actions }: NotesProps) {
  const own = usePartName("Notes");
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const note = list.current?.querySelector<HTMLElement>("[data-chosen='true']");
    if (chosen?.why === "new") {
      const words = note?.querySelector<HTMLElement>('[role="textbox"]');
      words?.focus();
      // A window that opens at the same moment gives the focus to its first field.
      const frame = requestAnimationFrame(() => {
        if (document.activeElement?.matches("[data-first], [data-window]")) words?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }
    if (chosen?.why === "highlight" || chosen?.why === "list")
      note?.scrollIntoView({ block: "nearest" });
    return undefined;
  }, [chosen]);

  return (
    <section aria-label={own} className={styles.notes}>
      {notes.length === 0 && (
        <p>Highlight a passage and press Add note. The note becomes an idea.</p>
      )}
      <output className={styles.hint}>{hint}</output>
      <ol ref={list} data-tour="notes">
        {notes.map((note) => {
          const { idea, place } = note;
          const { type, color } = idea;
          const { id, words } = note.passage;
          const passage = `“${words}”`;
          const isChosen = chosen?.id === id;
          return (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only follows the focus
            <li
              key={id}
              {...ideaPaint({ type, color })}
              data-chosen={isChosen}
              onFocus={() => {
                if (!isChosen) onChoose({ id, why: "note" });
              }}
            >
              {place ? (
                <button
                  type="button"
                  data-passage
                  className={styles.passage}
                  aria-pressed={isChosen}
                  title="Show it in the text"
                  onClick={() => onChoose({ id, why: "note" })}
                >
                  <b>{place.number}</b> {passage}
                </button>
              ) : (
                <p tabIndex={-1} data-passage>
                  {passage} · passage gone
                </p>
              )}
              <NoteFields story={story} change={change} note={note} {...actions} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}
