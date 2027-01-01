import { useEffect, useMemo, useRef } from "react";
import { notesOn } from "../model/passages.ts";
import { sceneTitle } from "../model/titles.ts";
import type { Inspector } from "../state/inspectors.ts";
import { NoteFields, type NoteActions } from "../ui/NoteFields.tsx";
import { ideaPaint } from "../ui/paint.ts";
import { useHint } from "../ui/useHint.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import styles from "./MarginNotes.module.css";
import { ToPassage } from "./ToPassage.tsx";
import type { NoteWindowActions } from "./useTextNotes.ts";

interface DetachedNoteProps
  extends Pick<ViewProps, "story" | "change">, Pick<NoteActions, "onOpenInIdeas"> {
  /** Its id is that of the passage. */
  readonly one: Inspector;
  readonly place: InspectorPlace;
  readonly actions: NoteWindowActions;
}

const LIMITS = { min: { width: 260, height: 200 }, max: { width: 720, height: 1200 } };

/** One note from the margin of Text in a window of its own. */
export function DetachedNote({ one, place, story, change, actions, ...rest }: DetachedNoteProps) {
  const { id, focusCount } = one;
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
  const title = sceneTitle(scene);
  const onReturn = () => actions.onReturn(one, scene, note);
  return (
    <FloatingWindow
      label={`Margin note${number} on “${note.passage.words}”, ${title}`}
      title={`${title}, note${number}`}
      {...standOf("note")}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onReturn}
      paint={ideaPaint(note.idea)}
      inspector={{
        ...place,
        margin: {
          why: note.place ? null : "Its passage is gone. Re-attach it first.",
          onReturn,
        },
      }}
    >
      <div ref={content} data-holds-note={id} className={styles.detached}>
        <ToPassage note={note} onPassage={() => actions.onPassage(scene, note)} />
        <NoteFields
          {...rest}
          story={story}
          change={change}
          note={note}
          isAlone
          onReattach={() => {
            const problem = actions.onReattach(scene, note.passage.id);
            if (problem !== null) showHint(problem);
          }}
          onGone={(words) => actions.onGone(scene.id, words)}
        />
        <output className={styles.hint}>{hint}</output>
      </div>
    </FloatingWindow>
  );
}
