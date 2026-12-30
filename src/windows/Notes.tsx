import { useEffect, useRef } from "react";
import { deleteIdea, editIdea } from "../model/ideas.ts";
import { ideaPaint } from "../ui/paint.ts";
import type { PassageNote } from "../model/passages.ts";
import { attempt } from "../state/attempt.ts";
import { DraftField } from "../ui/DraftField.tsx";
import { WebLinks } from "../ui/WebLinks.tsx";
import type { NoteChoice, ViewProps } from "../view.ts";
import styles from "./Notes.module.css";

interface NotesProps extends Pick<ViewProps, "story" | "change"> {
  readonly notes: readonly PassageNote[];
  readonly chosen: NoteChoice | null;
  readonly onChoose: (choice: NoteChoice) => void;
  readonly onOpenInIdeas: (id: string) => void;
  /** Opens the colours for a note. */
  readonly onColor: (id: string) => void;
  readonly onReattach: (id: string) => void;
  /** Called when a note is deleted, whose button had the focus. */
  readonly onDeleted: () => void;
  readonly hint: string;
}

/** The notes on the passages of a scene. Each is an idea. */
export function Notes({ story, change, notes, chosen, onChoose, hint, ...actions }: NotesProps) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const note = list.current?.querySelector<HTMLElement>("[data-chosen='true']");
    if (chosen?.why === "new") {
      const words = note?.querySelector("textarea");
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
    <section aria-label="Notes" className={styles.notes}>
      {notes.length === 0 && (
        <p>Highlight a passage and press Add note. The note becomes an idea.</p>
      )}
      <output className={styles.hint}>{hint}</output>
      <ol ref={list} data-tour="notes">
        {notes.map(({ idea: { id, text, type, color, about }, place }) => {
          const passage = `“${about?.passage ?? ""}”`;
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
              <DraftField
                label={`Note on ${passage}`}
                hideLabel
                lines={3}
                value={text}
                onSave={(words) => {
                  attempt(story, change, (now) => editIdea(now, id, { text: words }));
                  return null;
                }}
              />
              <WebLinks text={text} />
              <div className={styles.row}>
                {!place && (
                  <button
                    type="button"
                    aria-label={`Re-attach the note on ${passage}`}
                    onClick={() => actions.onReattach(id)}
                  >
                    Re-attach
                  </button>
                )}
                <button
                  type="button"
                  aria-label={`Colour of the note on ${passage}`}
                  onClick={() => actions.onColor(id)}
                >
                  Colour
                </button>
                <button
                  type="button"
                  aria-label={`Open in Ideas: the note on ${passage}`}
                  onClick={() => actions.onOpenInIdeas(id)}
                >
                  Open in Ideas
                </button>
                <button
                  type="button"
                  aria-label={`Delete the note on ${passage}`}
                  title="Delete this note"
                  onClick={() => {
                    attempt(story, change, (now) => deleteIdea(now, id));
                    actions.onDeleted();
                  }}
                >
                  ×
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
