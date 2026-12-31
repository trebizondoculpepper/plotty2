import { useRef } from "react";
import { deleteIdea, editIdea, resolveIdeas } from "../model/ideas.ts";
import { markChecked, setSource, type PassageNote } from "../model/passages.ts";
import { attempt } from "../state/attempt.ts";
import { unlinkFromPassage } from "./ideaActions.ts";
import type { ViewProps } from "../view.ts";
import { DraftField } from "./DraftField.tsx";
import styles from "./NoteFields.module.css";
import { Said } from "./Said.tsx";
import { useSaid } from "./useSaid.ts";
import { WebLinks } from "./WebLinks.tsx";

export interface NoteActions {
  readonly onOpenInIdeas: (id: string) => void;
  /** Opens the colours for a note. */
  readonly onColor: (id: string) => void;
  /** Gets the id of the passage. */
  readonly onReattach: (id: string) => void;
  /** Called when a note is unlinked, resolved or deleted, whose button had the focus. Gets the words for it. */
  readonly onGone: (words: string) => void;
}

interface NoteFieldsProps extends Pick<ViewProps, "story" | "change">, NoteActions {
  readonly note: PassageNote;
}

/** What can be done with a note on a passage, wherever it shows. Its passage stands above. */
export function NoteFields({ story, change, note, ...actions }: NoteFieldsProps) {
  const { idea, place, changed } = note;
  const { id, text, passages } = idea;
  const { id: passageId, words: quoted, checked } = note.passage;
  const passage = `“${quoted}”`;
  const source = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useSaid();
  return (
    <>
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
      {passages.length > 1 && (
        <p>This note is on {passages.length} passages. What you change shows at all of them.</p>
      )}
      <label className={styles.source}>
        <input
          ref={source}
          type="checkbox"
          checked={checked !== undefined}
          onChange={({ target }) =>
            attempt(story, change, (now) => setSource(now, passageId, target.checked))
          }
        />{" "}
        This is a source
      </label>
      {changed !== null && (
        <div className={styles.changed}>
          <p>
            <b>The passage was changed.</b>
          </p>
          <dl>
            <dt>Quoted</dt>
            <dd>{passage}</dd>
            <dt>Now</dt>
            <dd>“{changed}”</dd>
          </dl>
          <button
            type="button"
            aria-label={`Mark checked: the note on ${passage}`}
            onClick={() => {
              if (!attempt(story, change, (now) => markChecked(now, passageId)).ok) return;
              setSaid("Checked.");
              source.current?.focus();
            }}
          >
            Mark checked
          </button>
        </div>
      )}
      <Said>{said}</Said>
      <div className={styles.row}>
        {!place && (
          <button
            type="button"
            aria-label={`Re-attach the note on ${passage}`}
            onClick={() => actions.onReattach(passageId)}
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
          aria-label={`Unlink the note from ${passage}`}
          title="The idea stays"
          onClick={() => {
            if (unlinkFromPassage(story, change, passageId))
              actions.onGone("Passage unlinked. The idea stays in Ideas.");
          }}
        >
          Unlink
        </button>
        <button
          type="button"
          aria-label={`Resolve the note on ${passage}`}
          title="Done with it. All notes can reopen it"
          onClick={() => {
            if (attempt(story, change, (now) => resolveIdeas(now, [id])).ok)
              actions.onGone("Note resolved. All notes can reopen it.");
          }}
        >
          Resolve
        </button>
        <button
          type="button"
          aria-label={`Delete the note on ${passage}`}
          title="Delete this note"
          onClick={() => {
            attempt(story, change, (now) => deleteIdea(now, id));
            actions.onGone("Note deleted. Undo brings it back.");
          }}
        >
          ×
        </button>
      </div>
    </>
  );
}
