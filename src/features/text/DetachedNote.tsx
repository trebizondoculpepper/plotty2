import { useEffect, useMemo, useRef } from "react";
import { notesOn, type PassageNote } from "../../model/passages.ts";
import type { Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { NoteFields, type NoteActions } from "../../ui/NoteFields.tsx";
import { ideaPaint } from "../../ui/paint.ts";
import { useHint } from "../../ui/useHint.ts";
import type { ViewProps } from "../../view.ts";
import { FloatingWindow } from "../../windows/FloatingWindow.tsx";
import styles from "./MarginNotes.module.css";
import { ToPassage } from "./ToPassage.tsx";
import type { Detached } from "./useDetached.ts";

interface DetachedNoteProps
  extends Pick<ViewProps, "story" | "change">, Pick<NoteActions, "onOpenInIdeas" | "onColor"> {
  readonly of: Detached;
  readonly onPassage: (scene: Scene, note: PassageNote) => void;
  /** Attaches the note to what is selected in its scene, or says why not. */
  readonly onReattach: (scene: Scene, note: PassageNote) => string | null;
  readonly onReturn: (scene: Scene, note: PassageNote) => void;
  /** Called when the note is gone. Gets the words for it. */
  readonly onGone: (scene: Scene, words: string) => void;
}

const SIZE = { width: 320, height: 440 };
const LIMITS = { min: { width: 260, height: 200 }, max: { width: 720, height: 1200 } };
/** From the edges of the window, and from one to the next, in pixels. */
const EDGE = 24;
const TOP = 212;
const STEP = 32;

/** One note from the margin in a window of its own, over the page. */
export function DetachedNote(props: DetachedNoteProps) {
  const { of, story, change, onPassage, onReattach, onReturn, onGone, ...actions } = props;
  const { id, slot, focusCount } = of;
  const { scenes, ideas } = story;
  const content = useRef<HTMLDivElement>(null);
  const [hint, showHint] = useHint();
  const [scene, note] = useMemo(() => {
    const at = ideas.flatMap(({ passages }) => passages).find((passage) => passage.id === id);
    const scene = scenes.find((each) => each.id === at?.scene);
    const notes = scene ? notesOn({ ideas }, scene) : [];
    return [scene, notes.find(({ passage }) => passage.id === id)];
  }, [scenes, ideas, id]);

  useEffect(() => {
    content.current?.querySelector<HTMLElement>('[role="textbox"]')?.focus();
  }, [focusCount]);

  if (!scene || !note) return null;
  const number = note.place ? ` ${note.place.number}` : "";
  const passage = `“${note.passage.words}”`;
  const title = sceneTitle(scene);
  return (
    <FloatingWindow
      label={`Margin note${number} on ${passage}, ${title}`}
      title={`${title}, note${number}`}
      name={`margin-note-${slot + 1}`}
      start={{
        x: window.innerWidth - SIZE.width - EDGE - slot * STEP,
        y: TOP + slot * STEP,
        ...SIZE,
      }}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={() => onReturn(scene, note)}
      paint={ideaPaint(note.idea)}
    >
      <div ref={content} data-holds-note={id} className={styles.detached}>
        <ToPassage note={note} onPassage={() => onPassage(scene, note)} />
        <NoteFields
          {...actions}
          story={story}
          change={change}
          note={note}
          isAlone
          onReattach={() => {
            const problem = onReattach(scene, note);
            if (problem !== null) showHint(problem);
          }}
          onGone={(words) => onGone(scene, words)}
        />
        <output className={styles.hint}>{hint}</output>
        <button
          type="button"
          aria-label={`Return to margin: the note on ${passage}`}
          onClick={() => onReturn(scene, note)}
        >
          Return to margin
        </button>
      </div>
    </FloatingWindow>
  );
}
