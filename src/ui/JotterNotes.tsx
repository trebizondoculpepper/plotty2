import { useEffect, useMemo, useRef, useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { addNoteOn, editIdea, reopenIdea, resolveIdeas } from "../model/ideas.ts";
import { toPlainText } from "../model/richText.ts";
import type { Belonging, Idea } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import { attempt } from "../state/attempt.ts";
import { useJotterDraft } from "../state/jotterDrafts.ts";
import type { ViewProps } from "../view.ts";
import { FormattedText } from "./FormattedText.tsx";
import { unlinkDirectly } from "./ideaActions.ts";
import { distinctIdeaNames } from "./ideaNames.ts";
import styles from "./JotterNotes.module.css";
import { isSaveKey } from "./keys.ts";
import { Said } from "./Said.tsx";
import { useSaid } from "./useSaid.ts";
import { WebLinks } from "./WebLinks.tsx";

interface JotterNotesProps extends Pick<ViewProps, "story" | "change"> {
  /** The scene, the chapter or the book. */
  readonly link: Belonging;
  /** The title of that. */
  readonly name: string;
  readonly placeholder: string;
}

/** The notes on a scene, a chapter or the book. Each is an idea that is linked directly to it. */
export function JotterNotes({ story, change, link, name, placeholder }: JotterNotesProps) {
  const { ideas } = story;
  const area = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useJotterDraft(story, link.id);
  /** The author has just begun a note here, which was not waiting. */
  const [isBegun, setIsBegun] = useState(false);
  /** What gets the focus once it is there, as a selector. */
  const [next, setNext] = useState<{ readonly goal: string } | null>(null);
  const [said, setSaid] = useSaid();
  const notes = useMemo(
    () => ideas.filter(({ belongsTo }) => belongsTo.some(({ id }) => id === link.id)),
    [ideas, link.id],
  );
  const names = useMemo(() => distinctIdeaNames(notes), [notes]);

  useEffect(() => {
    if (next) area.current?.querySelector<HTMLElement>(next.goal)?.focus();
  }, [next]);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // Also its buttons, in a window that is small.
    if (isBegun) form.current?.scrollIntoView({ block: "nearest" });
  }, [isBegun]);

  /** Nothing is being written any more, and the button is back that began it. */
  function leave() {
    setIsBegun(false);
    setDraft(null);
    setNext({ goal: "[data-adds-note]" });
  }

  function save() {
    const words = draft ?? "";
    // A note without words is none.
    if (toPlainText(words).trim() === "") return leave();
    const edit = attempt(story, change, (now) => addNoteOn(now, words, link));
    if (!edit.ok) return;
    count("jotter.add");
    setIsBegun(false);
    setDraft(null);
    setNext({ goal: `[data-jotted="${CSS.escape(edit.thing.id)}"] [role="textbox"]` });
    setSaid("Note added. It is in Ideas too, without a place on the board.");
  }

  return (
    <div ref={area} className={styles.notes}>
      <Said>{said}</Said>
      {notes.length > 0 && (
        <ul aria-label={`Notes on ${name}`}>
          {notes.map((idea, at) => (
            <Note
              key={idea.id}
              idea={idea}
              label={`Note ${at + 1} on ${name}`}
              name={names.get(idea.id) || "a note without words"}
              onWrite={(text) => attempt(story, change, (now) => editIdea(now, idea.id, { text }))}
              onTurn={() => {
                const isDone = idea.where === "retired";
                const { ok } = isDone
                  ? attempt(story, change, (now) => reopenIdea(now, idea.id))
                  : attempt(story, change, (now) => resolveIdeas(now, [idea.id]));
                if (ok) setSaid(isDone ? "Note reopened." : "Note resolved. It stays here.");
              }}
              onUnlink={(button) => {
                const own = button.closest("li");
                const beside = own?.nextElementSibling ?? own?.previousElementSibling;
                const next =
                  beside?.querySelector<HTMLElement>("[data-resolves]") ??
                  area.current?.querySelector<HTMLElement>("[data-adds-note]");
                next?.focus();
                if (!unlinkDirectly(story, change, idea.id, link.id)) return;
                setSaid(`The note is no longer linked to “${name}”. It stays in Ideas.`);
              }}
            />
          ))}
        </ul>
      )}
      {draft === null ? (
        <div className={styles.row}>
          <button
            type="button"
            data-adds-note
            aria-label={`Add note on ${name}`}
            onClick={() => {
              setIsBegun(true);
              setDraft("");
            }}
          >
            Add note
          </button>
        </div>
      ) : (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the keys come from its field
        <form
          ref={form}
          aria-label={`New note on ${name}`}
          className={styles.note}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          // What is typed here belongs to the story that is saved.
          onKeyDown={(event) => {
            if (isSaveKey(event)) save();
          }}
        >
          <RichTextEditor
            label={`New note on ${name}`}
            size="note"
            tools="late"
            startsWriting={isBegun}
            placeholder={placeholder}
            value={draft}
            onChange={setDraft}
          />
          <div className={styles.row}>
            <button type="submit" data-adds-note>
              Save
            </button>
            <button type="button" onClick={leave}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

interface NoteProps {
  readonly idea: Idea;
  readonly label: string;
  /** Its first words, to tell its buttons from those of the others. */
  readonly name: string;
  readonly onWrite: (words: string) => void;
  /** Resolves or reopens it. */
  readonly onTurn: () => void;
  readonly onUnlink: (button: HTMLElement) => void;
}

/** One note, which is written in at once, or only read while it is resolved. */
function Note({ idea, label, name, onWrite, onTurn, onUnlink }: NoteProps) {
  const { id, text, where } = idea;
  const isDone = where === "retired";
  return (
    <li data-jotted={id} data-done={isDone} className={styles.note}>
      {isDone ? (
        <>
          <p className={styles.done}>Resolved</p>
          <FormattedText text={text} className={styles.words} />
        </>
      ) : (
        <RichTextEditor label={label} size="note" tools="late" value={text} onChange={onWrite} />
      )}
      <WebLinks text={toPlainText(text)} />
      <div className={styles.row}>
        <button
          type="button"
          data-resolves
          aria-label={`${isDone ? "Reopen" : "Resolve"} ${name}`}
          onClick={onTurn}
        >
          {isDone ? "Reopen" : "Resolve"}
        </button>
        <button
          type="button"
          aria-label={`Unlink ${name}`}
          title="The idea stays"
          onClick={({ currentTarget }) => onUnlink(currentTarget)}
        >
          Unlink
        </button>
      </div>
    </li>
  );
}
