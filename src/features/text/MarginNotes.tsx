import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { passageAnchor } from "../../editor/passages.ts";
import { plainWords } from "../../model/richText.ts";
import type { PassageNote } from "../../model/passages.ts";
import { NoteFields, type NoteActions } from "../../ui/NoteFields.tsx";
import { ideaPaint } from "../../ui/paint.ts";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useHeight } from "../../ui/useHeight.ts";
import { keepRoom } from "../../ui/useStillPage.ts";
import { WebLinks } from "../../ui/WebLinks.tsx";
import type { ViewProps } from "../../view.ts";
import type { NoteChoice } from "../../state/inspectors.ts";
import styles from "./MarginNotes.module.css";
import { useInReach } from "./useInReach.ts";

interface MarginNotesProps extends Pick<ViewProps, "story" | "change">, NoteActions {
  readonly notes: readonly PassageNote[];
  /** The last note above them on the page, which is on another scene. */
  readonly after: string | null;
  /** The note that is open. */
  readonly chosen: NoteChoice | null;
  readonly onChoose: (choice: NoteChoice | null) => void;
  /** Takes the focus to the passage of a note, or to the text if it is gone. */
  readonly onPassage: (note: PassageNote) => void;
  /** Whether they stand beside the text. Otherwise only the one that is open shows, below it. */
  readonly isBeside: boolean;
  /** They are in the list that floats over the page, and beside no text. */
  readonly isFloating: boolean;
  /** Whether those that are closed show, as a button each. */
  readonly hasButtons: boolean;
  /** How much of the window is covered at its top, in pixels. */
  readonly covered: number;
  /** Gets how much room the open note needs below its passage, in pixels. */
  readonly onRoom: (height: number) => void;
  readonly hint: string;
  /** The name of the scene. */
  readonly where: string;
}

/**
 * The notes on the passages of a scene, after its text. Their styles put each beside its passage,
 * and below the note before it where the two would overlap.
 */
export function MarginNotes(props: MarginNotesProps) {
  const {
    story,
    change,
    notes,
    after,
    chosen,
    onChoose,
    onPassage,
    isBeside,
    isFloating,
    hasButtons,
    covered,
    onRoom,
    hint,
    where,
  } = props;
  const list = useRef<HTMLOListElement>(null);

  const opensAt = useInReach(
    list,
    chosen,
    isFloating ? "list" : isBeside ? "beside" : "below",
    covered,
  );
  const afterClosing = useAfterClosing(chosen !== null);

  function close(note: PassageNote) {
    if (!isFloating) keepRoom();
    // Without a button of its own the note is gone from the page.
    if (hasButtons) {
      afterClosing(() => {
        const button = list.current?.querySelector<HTMLElement>(
          `[data-opens="${note.passage.id}"]`,
        );
        const words = list.current
          ?.closest("[data-reads]")
          ?.querySelector(`[data-note="${note.passage.id}"]`);
        if (isFloating) {
          button?.focus();
          return;
        }
        // The page stays, so the focus goes to what can be seen.
        const goesToWords = !isSeen(button, covered) && isSeen(words, covered);
        if (goesToWords) onPassage(note);
        else button?.focus({ preventScroll: true });
      });
    } else onPassage(note);
    onChoose(null);
  }

  return (
    <ol
      ref={list}
      aria-label={`Notes on ${where}`}
      data-margin-notes
      data-beside={isFloating ? undefined : isBeside}
      className={styles.notes}
    >
      {notes.map((note, i) => {
        const { idea, place, changed } = note;
        const { id, words: quoted } = note.passage;
        const text = plainWords(idea.text);
        const passage = `“${quoted}”`;
        const before = i === 0 ? after : notes[i - 1].passage.id;
        const at: CSSProperties & Record<"--passage" | "--own-place" | "--before", string> = {
          "--passage": passageAnchor(id),
          "--own-place": noteAnchor(id),
          "--before": before === null ? "--none" : noteAnchor(before),
        };
        const isOpen = chosen?.id === id;
        const flag = changed === null ? null : <b className={styles.flag}>Check the source</b>;
        return (
          <li
            key={id}
            style={at}
            data-chosen={isOpen}
            data-in-text={isOpen && note.place !== null && chosen.why !== "margin"}
          >
            {isOpen ? (
              <OpenNote
                {...{ story, change, onOpenInIdeas: props.onOpenInIdeas, onColor: props.onColor }}
                {...{ onReattach: props.onReattach, onGone: props.onGone, onRoom, hint }}
                isAtPassage={chosen.why !== "margin"}
                note={note}
                passage={passage}
                onPassage={() => {
                  onPassage(note);
                  onChoose({ id, why: "passage" });
                }}
                onClose={() => close(note)}
              />
            ) : (
              <div {...ideaPaint(idea)} className={styles.closed}>
                <button
                  type="button"
                  aria-expanded={false}
                  className={styles.words}
                  data-opens={id}
                  onClick={({ currentTarget }) => {
                    if (!isFloating) {
                      keepRoom();
                      opensAt(currentTarget);
                    }
                    onChoose({ id, why: "margin" });
                  }}
                >
                  <span className={styles.unseen}>Note </span>
                  <b>{place?.number ?? "–"}</b>
                  <span className={styles.unseen}>
                    {" "}
                    on {passage}
                    {place ? "" : ", passage gone"}:
                  </span>{" "}
                  <span className={styles.start}>{text.trim() === "" ? passage : text}</span> {flag}
                </button>
                {isBeside && <WebLinks text={text} />}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

const noteAnchor = (id: string) => `--note-${id}`;

interface OpenNoteProps extends Pick<
  MarginNotesProps,
  "story" | "change" | "onRoom" | "hint" | keyof NoteActions
> {
  readonly note: PassageNote;
  readonly passage: string;
  /** It stands at its passage, and so needs room there. */
  readonly isAtPassage: boolean;
  readonly onPassage: () => void;
  readonly onClose: () => void;
}

function OpenNote(props: OpenNoteProps) {
  const { note, passage, isAtPassage, onPassage, onClose, onRoom, hint, ...rest } = props;
  const card = useRef<HTMLDivElement>(null);
  const height = useHeight(card);
  useLayoutEffect(() => {
    if (!isAtPassage) return undefined;
    onRoom(height);
    return () => onRoom(0);
  }, [onRoom, isAtPassage, height]);

  function onKeyDown(event: KeyboardEvent) {
    // The field takes the first one, to bring back what it had.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    onClose();
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape does what "Close" does
    <div ref={card} {...ideaPaint(note.idea)} className={styles.open} onKeyDown={onKeyDown}>
      <div className={styles.head}>
        {note.place ? (
          <button
            type="button"
            className={styles.passage}
            title="Go to passage"
            onClick={onPassage}
          >
            <span className={styles.unseen}>Go to passage, note </span>
            <b>{note.place.number}</b> <span className={styles.quoted}>{passage}</span>
          </button>
        ) : (
          <p>
            <span className={styles.quoted}>{passage}</span> · passage gone
          </p>
        )}
        <button type="button" aria-label={`Close the note on ${passage}`} onClick={onClose}>
          Close
        </button>
      </div>
      <NoteFields {...rest} note={note} isAlone />
      <output className={styles.hint}>{hint}</output>
    </div>
  );
}

function isSeen(element: Element | null | undefined, covered: number): boolean {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return top >= covered && bottom <= window.innerHeight;
}
