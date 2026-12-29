import { useEffect, useRef } from "react";
import { deleteIdea, editIdea } from "../model/ideas.ts";
import { webAddresses } from "../model/links.ts";
import type { PassageNote } from "../model/passages.ts";
import { attempt } from "../state/attempt.ts";
import { DraftField } from "../ui/DraftField.tsx";
import type { NoteChoice, ViewProps } from "../view.ts";
import styles from "./Notes.module.css";

interface NotesProps extends Pick<ViewProps, "story" | "change"> {
  readonly notes: readonly PassageNote[];
  readonly chosen: NoteChoice | null;
  readonly onChoose: (choice: NoteChoice) => void;
  readonly onOpenInIdeas: (id: string) => void;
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
    if (chosen?.why === "new") note?.querySelector("textarea")?.focus();
    if (chosen?.why === "highlight") note?.scrollIntoView({ block: "nearest" });
  }, [chosen]);

  return (
    <section aria-label="Notes" className={styles.notes}>
      {notes.length === 0 && (
        <p>Highlight a passage and press Add note. The note becomes an idea.</p>
      )}
      <output className={styles.hint}>{hint}</output>
      <ol ref={list}>
        {notes.map(({ idea: { id, text, type, where, about }, place }) => {
          const passage = `“${about?.passage ?? ""}”`;
          const links = webAddresses(text);
          const isChosen = chosen?.id === id;
          return (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only follows the focus
            <li
              key={id}
              data-idea-type={type}
              data-chosen={isChosen}
              onFocus={() => {
                if (!isChosen) onChoose({ id, why: "note" });
              }}
            >
              {place ? (
                <button
                  type="button"
                  className={styles.passage}
                  aria-pressed={isChosen}
                  title="Show it in the text"
                  onClick={() => onChoose({ id, why: "note" })}
                >
                  <b>{place.number}</b> {passage}
                </button>
              ) : (
                <p>{passage} · passage gone</p>
              )}
              {where !== "board" && <p>{where === "used" ? "Used" : "Parked"}</p>}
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
              {links.length > 0 && (
                <ul>
                  {links.map(({ href, shown }) => (
                    <li key={href}>
                      <a href={href} target="_blank" rel="noopener noreferrer">
                        {shown}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <div className={styles.row}>
                {!place && (
                  <button type="button" onClick={() => actions.onReattach(id)}>
                    Re-attach
                  </button>
                )}
                <button type="button" onClick={() => actions.onOpenInIdeas(id)}>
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
