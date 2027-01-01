import { useAfterClosing } from "../ui/useAfterClosing.ts";
import { LinkPassage, type SelectedPassage } from "../ui/LinkPassage.tsx";
import { placedIn } from "../model/placement.ts";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { RichTextEditor, type PassageFinder } from "../editor/RichTextEditor.tsx";
import { activeIdeas } from "../model/ideas.ts";
import {
  addNote,
  highlightIds,
  moveNote,
  notesOn,
  type Passage,
  type PassageField,
} from "../model/passages.ts";
import { sceneHeading } from "../model/scenePlace.ts";
import { quarters } from "../model/quarters.ts";
import { countWords } from "../model/richText.ts";
import { moveScenes, stepScenes } from "../model/sceneOrder.ts";
import { importanceOf, IMPORTANCES, readTarget } from "../model/sceneWeight.ts";
import {
  deleteScenes,
  weighScene,
  type Scene,
  type SceneWords,
  type Story,
  type StoryEdit,
} from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { writeScene } from "../model/tagLinks.ts";
import { attempt } from "../state/attempt.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { ChapterSelect } from "../ui/ChapterSelect.tsx";
import { ColorDot } from "../ui/ColorDot.tsx";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { DraftField } from "../ui/DraftField.tsx";
import { Illustrate } from "../ui/Illustrate.tsx";
import { IdeaList } from "../ui/IdeaList.tsx";
import { scenePaint } from "../ui/paint.ts";
import { Said } from "../ui/Said.tsx";
import { moveWords } from "../ui/sceneMoves.ts";
import { SceneTags } from "../ui/SceneTags.tsx";
import { useSceneNames } from "../ui/useSceneNames.ts";
import { useSaid } from "../ui/useSaid.ts";
import { useHint } from "../ui/useHint.ts";
import type { ViewProps } from "../view.ts";
import type { NoteChoice } from "../state/inspectors.ts";
import styles from "./SceneInspector.module.css";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import { LinkedIdeas } from "./LinkedIdeas.tsx";
import { Notes } from "./Notes.tsx";
import { ScenePicture } from "./ScenePicture.tsx";
import { usePartName } from "../ui/partName.ts";
import { divisionOf } from "../model/storyKind.ts";

interface NoteProps {
  readonly note: NoteChoice | null;
  readonly onNote: (note: NoteChoice | null) => void;
  readonly onOpenInIdeas: (id: string) => void;
  /** Opens the colours for a note. */
  readonly onNoteColor: (id: string) => void;
  /** Whether the column with the notes is open, and what opens or closes it. */
  readonly showsNotes: boolean;
  readonly turnNotes: () => void;
  /** A scene whose main text is to be open. Each time it is a new object. */
  readonly wantedText: { readonly id: string } | null;
  /** The same for its linked ideas. */
  readonly wantedIdeas: { readonly id: string } | null;
}

interface SceneInspectorProps extends Pick<ViewProps, "story" | "change">, NoteProps {
  /** The id of the scene. Null until one is clicked. */
  readonly current: string | null;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  readonly onInspectIdea: (id: string) => void;
  readonly onClose: () => void;
  /** Takes the title that the scene had. */
  readonly onDeleted: (title: string) => void;
  readonly onColor: (id: string) => void;
}

const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };

/** The window for working on a scene. */
export function SceneInspector({
  story,
  change,
  current,
  place,
  focusCount,
  onClose,
  onDeleted,
  onColor,
  onInspectIdea,
  ...notes
}: SceneInspectorProps) {
  const scene = story.scenes.find(({ id }) => id === current);
  const paint = scene && scenePaint(scene.color, quarters(story).get(scene.id));
  const heading = scene && sceneHeading(story, scene);
  return (
    <FloatingWindow
      label="Scene Inspector"
      title={heading ?? "Scene"}
      about={heading}
      {...standOf("scene")}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
      paint={paint}
      inspector={place}
    >
      {scene ? (
        <SceneFields
          key={scene.id}
          story={story}
          change={change}
          scene={scene}
          onDeleted={onDeleted}
          onInspectIdea={onInspectIdea}
          dot={
            paint && (
              <ColorDot
                name="this scene"
                color={scene.color}
                paint={paint}
                onClick={() => onColor(scene.id)}
              />
            )
          }
          {...notes}
        />
      ) : (
        <p>Click a scene to edit it here. The panel follows the scene you click.</p>
      )}
    </FloatingWindow>
  );
}

interface SceneFieldsProps extends Pick<ViewProps, "story" | "change">, NoteProps {
  readonly scene: Scene;
  /** Takes the title that the scene had. */
  readonly onDeleted: (title: string) => void;
  readonly onInspectIdea: (id: string) => void;
  /** Its colour. */
  readonly dot: ReactNode;
}

function SceneFields(props: SceneFieldsProps) {
  const { story, change, scene, onDeleted, note, onNote, onOpenInIdeas, onNoteColor } = props;
  const { showsNotes, turnNotes, wantedText } = props;
  const { id, title, chapter, prompt, precis, text } = scene;
  const keep = (words: Partial<SceneWords>, named?: readonly string[]) =>
    attempt(story, change, (now) => writeScene(now, id, words, named));
  const names = useSceneNames(props, scene);
  const [said, setSaid] = useSaid();
  const move = (run: (now: Story) => StoryEdit<unknown, unknown>) => {
    const edit = attempt(story, change, run);
    if (edit.ok) setSaid(moveWords(story, edit.story, [id]));
  };
  const ideas = activeIdeas(story).filter(({ became }) => became.some((link) => link.id === id));

  const fromIdea = usePartName("From idea");
  const area = useRef<HTMLDivElement>(null);
  const notesButton = useRef<HTMLButtonElement>(null);
  const finders = { precis: useRef<PassageFinder>(null), text: useRef<PassageFinder>(null) };
  /** Where the author wrote or selected last. */
  const lastField = useRef<PassageField>("precis");
  const [hint, showHint] = useHint();
  const notesId = useId();
  const notes = useMemo(() => notesOn(story, scene), [story, scene]);
  const goTo = note?.why === "note" || note?.why === "list" ? note : null;

  useEffect(() => {
    if (!goTo) return undefined;
    // The window can get the focus at the same moment, which would scroll it to the top.
    const frame = requestAnimationFrame(() => {
      const passage = area.current?.querySelector(`[data-note="${CSS.escape(goTo.id)}"]`);
      passage?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [goTo]);

  function add(field: PassageField, passage: Passage) {
    const edit = attempt(story, change, (now) => addNote(now, id, field, passage));
    if (!edit.ok) return;
    if (!showsNotes) turnNotes();
    onNote({ id: edit.thing.id, why: "new" });
  }

  const [linking, setLinking] = useState<SelectedPassage | null>(null);
  const afterLinking = useAfterClosing(linking !== null);

  function reattach(passageId: string) {
    const field = lastField.current;
    const passage = finders[field].current?.find() ?? "Highlight some text first";
    if (typeof passage === "string") showHint(passage);
    else if (attempt(story, change, (now) => moveNote(now, passageId, field, passage)).ok) {
      setSaid("Note attached.");
    }
  }

  const passagesOf = (field: PassageField) => ({
    onFocus() {
      lastField.current = field;
    },
    passages: {
      notes,
      known: highlightIds(story, id),
      selected: note?.id ?? null,
      onSelect(passageId: string, withKeys: boolean) {
        if (withKeys && !showsNotes) turnNotes();
        onNote({ id: passageId, why: withKeys ? "new" : "highlight" });
      },
      onAdd: (passage: Passage) => add(field, passage),
      onLinkIdea: (passage: Passage) => setLinking({ field, passage }),
      finder: finders[field],
    },
  });

  return (
    <div ref={area} className={`${styles.scene} ${styles.fields}`}>
      <div className={styles.head}>
        <label className={styles.title}>
          Title
          <input
            data-first
            data-in-story
            type="text"
            autoComplete="off"
            value={title}
            onChange={({ target }) => keep({ title: target.value })}
          />
        </label>
        {props.dot}
      </div>
      <div className={styles.row}>
        <label>
          {divisionOf(story).One}{" "}
          <ChapterSelect
            story={story}
            value={chapter}
            onChange={(endOf) => move((now) => moveScenes(now, [id], { endOf }))}
          />
        </label>
        {placedIn(story)(scene) &&
          (["earlier", "later"] as const).map((direction) => (
            <button
              key={direction}
              type="button"
              aria-label={`Move one place ${direction}`}
              title={`Move one place ${direction}`}
              aria-disabled={stepScenes(story, [id], direction) === story}
              onClick={() =>
                move((now) => ({ ok: true, story: stepScenes(now, [id], direction), thing: null }))
              }
            >
              <span aria-hidden="true">{direction === "earlier" ? "↑" : "↓"}</span>
            </button>
          ))}
        <ConfirmButton
          label="Delete"
          name="Delete this scene"
          question="Delete scene?"
          onConfirm={() => {
            attempt(story, change, (now) => deleteScenes(now, [id]));
            onDeleted(sceneTitle(scene));
          }}
        />
      </div>

      <Said>{said}</Said>

      <SceneWeights story={story} change={change} scene={scene} />

      <SceneTags label="Tags of this scene" story={story} change={change} scene={scene} />

      <div className={styles.row}>
        <button
          ref={notesButton}
          type="button"
          aria-expanded={showsNotes}
          aria-controls={showsNotes ? notesId : undefined}
          onClick={() => {
            onNote(null);
            turnNotes();
          }}
        >
          Notes{notes.length > 0 && ` (${notes.length})`}
        </button>
        <Illustrate key={id} story={story} change={change} of={id} />
      </div>
      <div className={styles.texts} data-notes={showsNotes}>
        <div className={styles.fields}>
          <div data-part="precis" className={`${styles.part} ${styles.precis}`}>
            <h3>Précis</h3>
            <RichTextEditor
              label="Précis"
              size="note"
              placeholder={prompt.trim() === "" ? "What happens in this scene?" : prompt}
              value={precis}
              onChange={(value, named) => keep({ precis: value }, named)}
              names={names}
              {...passagesOf("precis")}
            />
          </div>
          <MainText
            text={text}
            wanted={
              notes.some(({ passage, place }) => passage.id === goTo?.id && place?.field === "text")
                ? goTo
                : wantedText
            }
            onChange={(value, named) => keep({ text: value }, named)}
            names={names}
            {...passagesOf("text")}
          />
        </div>
        {showsNotes && (
          <div id={notesId} className={styles.notes}>
            <Notes
              story={story}
              change={change}
              notes={notes}
              chosen={note}
              onChoose={onNote}
              onOpenInIdeas={onOpenInIdeas}
              onColor={onNoteColor}
              onReattach={reattach}
              onGone={(words) => {
                setSaid(words);
                notesButton.current?.focus();
              }}
              hint={hint}
            />
          </div>
        )}
      </div>

      {linking && (
        <LinkPassage
          story={story}
          change={change}
          scene={scene}
          selected={linking}
          onLinked={(passageId, words) => {
            setSaid(words);
            afterLinking(() => {
              if (!showsNotes) turnNotes();
              onNote({ id: passageId, why: "new" });
            });
            setLinking(null);
          }}
          onClose={() => setLinking(null)}
        />
      )}

      <ScenePicture
        key={`picture-${id}`}
        story={story}
        change={change}
        scene={scene}
        onSay={setSaid}
      />

      <LinkedIdeas
        story={story}
        change={change}
        link={{ kind: "scene", id }}
        name={sceneTitle(scene)}
        wanted={props.wantedIdeas}
        onInspect={props.onInspectIdea}
      />

      {ideas.length > 0 && (
        <section aria-label={fromIdea} className={styles.part}>
          <h3>From idea:</h3>
          <IdeaList ideas={ideas} onIdea={onOpenInIdeas} />
        </section>
      )}
    </div>
  );
}

/** How much the scene matters and how long it is meant to be, which the wheel can show. */
function SceneWeights({
  story,
  change,
  scene,
}: Pick<SceneFieldsProps, "story" | "change" | "scene">) {
  const { id, importance, target } = scene;
  return (
    <div className={`${styles.row} ${styles.weights}`}>
      <label>
        Importance{" "}
        <select
          value={importance}
          onChange={(event) => {
            const chosen = importanceOf(Number(event.target.value));
            if (chosen === null) return;
            attempt(story, change, (now) => weighScene(now, id, { importance: chosen }));
          }}
        >
          {IMPORTANCES.map(({ value, name }) => (
            <option key={value} value={value}>
              {value} {name}
            </option>
          ))}
        </select>
      </label>
      <DraftField
        label="Target words"
        inputMode="numeric"
        placeholder="None"
        value={target === null ? "" : target.toLocaleString("en")}
        onSave={(typed) => {
          const words = readTarget(typed);
          if (words === "wrong") return "Type a whole number of words, up to 1,000,000.";
          attempt(story, change, (now) => weighScene(now, id, { target: words }));
          return null;
        }}
      />
    </div>
  );
}

interface MainTextProps extends Pick<
  ComponentProps<typeof RichTextEditor>,
  "onChange" | "onFocus" | "passages" | "names"
> {
  readonly text: string;
  /** What asks for the text to be open, such as a note whose passage is there. */
  readonly wanted: { readonly id: string } | null;
}

/** The whole text of the scene, which an author may never write here. */
function MainText({ text, wanted, ...field }: MainTextProps) {
  const [unfolded, turn] = useSwitch("main-text", true);
  // It never folds by itself while the author writes, whether the first word or the last one goes.
  const [open, setOpen] = useState(text !== "" && unfolded);
  const [shown, setShown] = useState<MainTextProps["wanted"]>(null);
  if (wanted !== shown) {
    setShown(wanted);
    if (wanted) setOpen(true);
  }
  const words = countWords(text);
  return (
    <div className={styles.part}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          className={styles.fold}
          onClick={() => {
            setOpen(!open);
            if (text !== "" && unfolded === open) turn();
          }}
        >
          <span aria-hidden="true">{open ? "▾" : "▸"}</span> Main text
          {words > 0 && ` — ${words} ${words === 1 ? "word" : "words"}`}
        </button>
      </h3>
      {!open && text === "" && <p className={styles.quiet}>Write the main text, if you like</p>}
      {open && (
        <RichTextEditor
          label="Main text"
          size="page"
          placeholder="Write or paste this scene's text here..."
          value={text}
          {...field}
        />
      )}
    </div>
  );
}
