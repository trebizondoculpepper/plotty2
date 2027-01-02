import { useRef } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { deleteIdea, editIdea, resolveIdeas } from "../model/ideas.ts";
import { markChecked, setSource, type PassageNote } from "../model/passages.ts";
import { toPlainText } from "../model/richText.ts";
import { attempt } from "../state/attempt.ts";
import { unlinkFromPassage } from "./ideaActions.ts";
import type { ViewProps } from "../view.ts";
import styles from "./NoteFields.module.css";
import { PartColor } from "./PartColor.tsx";
import { Said } from "./Said.tsx";
import { useSaid } from "./useSaid.ts";
import { WebLinks } from "./WebLinks.tsx";
import { Tip } from "./Tip.tsx";
import { TouchWord } from "./TouchWord.tsx";

export interface NoteActions {
  readonly onOpenInIdeas: (id: string) => void;
  /** Gets the id of the passage. */
  readonly onReattach: (id: string) => void;
  /** Called when a note is unlinked, resolved or deleted, whose button had the focus. Gets the words for it. */
  readonly onGone: (words: string) => void;
}

interface NoteFieldsProps extends Pick<ViewProps, "story" | "change">, NoteActions {
  readonly note: PassageNote;
  /** Whether it is the only one that is open, so that it can have its tools at once. */
  readonly isAlone?: boolean;
}

/** What can be done with a note on a passage, wherever it shows. Its passage stands above. */
export function NoteFields({ story, change, note, isAlone = false, ...actions }: NoteFieldsProps) {
  const { idea, place, changed } = note;
  const { id, text, passages } = idea;
  const { id: passageId, words: quoted, checked } = note.passage;
  const passage = `“${quoted}”`;
  const source = useRef<HTMLInputElement>(null);
  const [said, setSaid] = useSaid();
  return (
    <>
      <RichTextEditor
        label={`Note on ${passage}`}
        size="note"
        tools={isAlone ? "below" : "late"}
        value={text}
        onChange={(words) => attempt(story, change, (now) => editIdea(now, id, { text: words }))}
      />
      <WebLinks text={toPlainText(text)} />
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
        <PartColor
          {...{ story, change }}
          part="ideas"
          ids={[id]}
          label={`Colour of the note on ${passage}`}
        >
          Colour
        </PartColor>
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
        <Tip>
          <button
            type="button"
            aria-label={`Delete the note on ${passage}`}
            onClick={() => {
              attempt(story, change, (now) => deleteIdea(now, id));
              actions.onGone("Note deleted. Undo brings it back.");
            }}
          >
            ×<TouchWord>Delete</TouchWord>
          </button>
        </Tip>
      </div>
    </>
  );
}
