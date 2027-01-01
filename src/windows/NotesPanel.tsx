import { notesOn, type PassageNote } from "../model/passages.ts";
import type { Scene } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import type { Inspector, NoteChoice } from "../state/inspectors.ts";
import { useAtRest } from "./useAtRest.ts";
import type { NoteActions } from "../ui/NoteFields.tsx";
import { useHint } from "../ui/useHint.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import { MarginNotes } from "./MarginNotes.tsx";
import styles from "./NotesPanel.module.css";
import type { Listed, TextNotes } from "./textNotes.ts";
import type { NoteWindowActions } from "./useTextNotes.ts";

interface NotesPanelProps
  extends Pick<ViewProps, "story" | "change">, Pick<NoteActions, "onOpenInIdeas"> {
  /** Its id is that of the only scene, or null for all notes. */
  readonly one: Inspector;
  readonly place: InspectorPlace;
  readonly actions: NoteWindowActions;
  readonly notes: TextNotes;
  readonly listed: Listed;
  /** Whether Text is open, which puts all its notes in here. */
  readonly hasText: boolean;
  readonly onBody: (body: HTMLElement | null) => void;
  readonly onShowAll: () => void;
}

const LIMITS = { min: { width: 260, height: 200 }, max: { width: 720, height: 1200 } };

/** The notes in the margin of Text as one list, or those on one scene. */
export function NotesPanel({ one, place, onBody, onShowAll, hasText, ...props }: NotesPanelProps) {
  const { story, actions, listed } = props;
  const scene = story.scenes.find(({ id }) => id === one.id);
  const onReturn = () => actions.onReturnList(one);
  return (
    <FloatingWindow
      label="Margin notes"
      title={scene ? `Margin notes: ${sceneTitle(scene)}` : "MARGIN NOTES"}
      about={scene && sceneTitle(scene)}
      {...standOf("notes")}
      limits={LIMITS}
      focusCount={one.focusCount}
      onClose={onReturn}
      inspector={{ ...place, margin: { why: null, onReturn } }}
    >
      {scene ? (
        <div className={styles.list}>
          {!one.follows && (
            <button type="button" onClick={onShowAll}>
              Show all notes
            </button>
          )}
          <OwnNotes {...props} one={one} scenes={[scene]} hasPrecis />
        </div>
      ) : hasText ? (
        <div ref={onBody} className={styles.list} />
      ) : (
        <OwnNotes
          {...props}
          one={one}
          scenes={listed.scenes.flatMap((id) => story.scenes.find((each) => each.id === id) ?? [])}
          hasPrecis={listed.hasPrecis}
        />
      )}
    </FloatingWindow>
  );
}

interface OwnNotesProps extends Omit<
  NotesPanelProps,
  "place" | "listed" | "hasText" | "onBody" | "onShowAll"
> {
  readonly scenes: readonly Scene[];
  /** Whether those on a précis show. */
  readonly hasPrecis: boolean;
}

/** The notes that the window draws itself, as they aren't the ones that Text has. */
function OwnNotes({ one, scenes, hasPrecis, ...props }: OwnNotesProps) {
  const { story } = props;
  const chosen = useAtRest(one.note);
  const noted = scenes
    .map((scene) => ({
      scene,
      notes: notesOn(story, scene).filter(({ place }) => hasPrecis || place?.field !== "precis"),
    }))
    .filter(({ notes }) => notes.length > 0);
  return (
    <div className={styles.list}>
      {noted.length === 0 && <p>{one.id === null ? "No notes." : "No notes on this scene."}</p>}
      {noted.map(({ scene, notes }) => (
        <SceneNotes key={scene.id} {...props} {...{ one, scene, chosen }} own={notes} />
      ))}
    </div>
  );
}

interface SceneNotesProps extends Omit<OwnNotesProps, "scenes" | "hasPrecis"> {
  readonly scene: Scene;
  readonly own: readonly PassageNote[];
  readonly chosen: NoteChoice | null;
}

function SceneNotes(props: SceneNotesProps) {
  const { story, change, scene, own, chosen, actions, notes, onOpenInIdeas } = props;
  const [hint, showHint] = useHint();
  const title = sceneTitle(scene);
  const choose = (choice: NoteChoice | null) => notes.onChoose(choice, null);
  return (
    <section>
      <h3>{title}</h3>
      <div data-notes-of={scene.id}>
        <MarginNotes
          {...{ story, change, hint, onOpenInIdeas }}
          notes={own}
          after={null}
          chosen={own.some(({ passage }) => passage.id === chosen?.id) ? chosen : null}
          onChoose={choose}
          onPassage={(note) => actions.onPassage(scene, note)}
          isBeside={false}
          isFloating
          hasButtons
          covered={0}
          onRoom={noRoom}
          scene={scene.id}
          where={title}
          isDetached={notes.isDetached}
          onDetached={notes.onFocus}
          onDetach={
            notes.onDetach &&
            ((id) => {
              choose(null);
              notes.onDetach?.(id);
            })
          }
          onReattach={(id) => {
            const problem = actions.onReattach(scene, id);
            if (problem !== null) showHint(problem);
          }}
          onGone={(words) => {
            choose(null);
            actions.onGone(scene.id, words);
          }}
        />
      </div>
    </section>
  );
}

/** Its notes stand in a list, and need none at a passage. */
const noRoom = () => {};
