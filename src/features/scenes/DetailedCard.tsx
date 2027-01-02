import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { LinkPassage, type SelectedPassage } from "../../ui/LinkPassage.tsx";
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { RichTextEditor, type PassageFinder } from "../../editor/RichTextEditor.tsx";
import { editIdea } from "../../model/ideas.ts";
import { addNote, highlightIds, notesOn } from "../../model/passages.ts";
import type { Quarter } from "../../model/quarters.ts";
import { countWords, toPlainText } from "../../model/richText.ts";
import { moveScenes, type SceneSpot } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { writeScene } from "../../model/tagLinks.ts";
import { attempt } from "../../state/attempt.ts";
import { ChapterSelect } from "../../ui/ChapterSelect.tsx";
import { ColorDot } from "../../ui/ColorDot.tsx";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { useSceneNames } from "../../ui/useSceneNames.ts";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { scenePaint } from "../../ui/paint.ts";
import { useSceneActions } from "../../ui/SceneActions.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { SceneTags } from "../../ui/SceneTags.tsx";
import { StampMenu } from "../../ui/StampMenu.tsx";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { IdeaLightsContext } from "../../ui/ideaLights.ts";
import { JotterNotes } from "../../ui/JotterNotes.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { useMovableScene } from "../../ui/useMovableScene.ts";
import { WebLinks } from "../../ui/WebLinks.tsx";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { AddHere } from "./AddHere.tsx";
import styles from "./DetailedCard.module.css";
import look from "./SceneCard.module.css";
import { TitleField } from "./TitleField.tsx";
import { divisionOf } from "../../model/storyKind.ts";
import { Tip } from "../../ui/Tip.tsx";

interface DetailedCardProps extends Pick<ViewProps, "story" | "change" | "onOpen"> {
  readonly scene: Scene;
  /** The scenes next to it in its group, by their ids. */
  readonly before: string | undefined;
  readonly after: string | undefined;
  readonly quarter: Quarter | undefined;
  readonly isCurrent: boolean;
  readonly isFaded: boolean;
  /** Whether the author came here to see this scene. */
  readonly isStart: boolean;
  /** Whether its précis is open for writing, which only one is at a time. */
  readonly isWriting: boolean;
  readonly onWrite: () => void;
  readonly onCurrent: () => void;
  readonly onAdd: (spot: SceneSpot) => void;
}

/** A scene with everything but its main text. */
export function DetailedCard(props: DetailedCardProps) {
  const { story, change, scene, before, after, isCurrent, onOpen, onCurrent, onAdd } = props;
  const { id, chapter, text } = scene;
  const name = sceneTitle(scene);
  const paint = scenePaint(scene.color, props.quarter);
  const { moveProps, gripRef } = useMovableScene(id);
  const { className, ...move } = moveProps;
  const actions = useSceneActions();
  const { counts } = useContext(IdeaLightsContext);
  const [showsJotter, setShowsJotter] = useState(false);
  const [showsNotes, setShowsNotes] = useState(false);
  const [newNote, setNewNote] = useState<string | null>(null);
  const card = useRef<HTMLElement>(null);

  // Moving a card on the page can take the focus from its button.
  const stepped = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (stepped.current === null) return;
    card.current?.querySelector<HTMLElement>(`[data-step="${stepped.current}"]`)?.focus();
    stepped.current = null;
  }, [story]);

  const step = (direction: "up" | "down", spot: SceneSpot | null) => (
    <Tip>
      <button
        type="button"
        data-step={direction}
        aria-label={`Move ${name} ${direction}`}
        aria-disabled={spot === null}
        onClick={() => {
          if (!spot) return;
          stepped.current = direction;
          actions.move([id], (now) => moveScenes(now, [id], spot));
        }}
      >
        <span aria-hidden="true">{direction === "up" ? "↑" : "↓"}</span>
      </button>
    </Tip>
  );

  return (
    <div {...move} className={`${styles.place} ${className}`}>
      <AddHere name={`Add a scene before ${name}`} onAdd={() => onAdd({ before: id })} />
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only follows the focus */}
      <article
        ref={card}
        data-scene={id}
        tabIndex={-1}
        aria-label={name}
        aria-current={isCurrent}
        aria-describedby={placeId(id)}
        {...paint}
        data-dimmed={props.isFaded}
        data-start={props.isStart}
        data-part="card"
        className={`${look.card} ${styles.card}`}
        onFocus={() => {
          if (!isCurrent) onCurrent();
        }}
      >
        <div className={styles.head}>
          <SceneGrip gripRef={gripRef} />
          <TitleField story={story} change={change} scene={scene} />
          <ColorDot
            {...{ story, change, id }}
            part="scenes"
            name={name}
            color={scene.color}
            paint={paint}
          />
          {step("up", before === undefined ? null : { before })}
          {step("down", after === undefined ? null : { after })}
        </div>
        <div className={styles.body}>
          <div className={styles.words}>
            <Precis
              {...props}
              onNote={(idea) => {
                setShowsNotes(true);
                setNewNote(idea);
              }}
            />
            <FoldedPart
              name="Jotter"
              hasMore={counts.has(id)}
              isOpen={showsJotter}
              onTurn={() => setShowsJotter(!showsJotter)}
            >
              <div className={styles.jotter}>
                <JotterNotes
                  story={story}
                  change={change}
                  link={{ kind: "scene", id }}
                  name={name}
                  placeholder="Jot ideas, quotes or citations here..."
                />
              </div>
            </FoldedPart>
            <PassageNotes
              {...props}
              isOpen={showsNotes}
              onTurn={() => setShowsNotes(!showsNotes)}
              newNote={newNote}
            />
          </div>
          <SceneTags story={story} change={change} scene={scene} label={`Tags of ${name}`} />
        </div>
        <div className={styles.foot}>
          <ChapterSelect
            label={`${divisionOf(story).One} of ${name}`}
            story={story}
            value={chapter}
            onChange={(endOf) => actions.move([id], (now) => moveScenes(now, [id], { endOf }))}
          />
          <span>{count(countWords(text), "word")}</span>
          <Stamps story={story} scene={scene} />
          <IdeaBulb link={{ kind: "scene", id: scene.id }} name={sceneTitle(scene)} />
          <StampMenu story={story} change={change} scene={scene} />
          <button type="button" aria-label={`Open ${name}`} onClick={() => onOpen(id)}>
            Open
          </button>
          <ConfirmButton
            label="Delete"
            name={`Delete ${name}`}
            question="Delete scene?"
            onConfirm={() => actions.remove([id])}
          />
        </div>
      </article>
    </div>
  );
}

interface PrecisProps extends DetailedCardProps {
  /** Shows the notes, and starts writing in one that is new. */
  readonly onNote: (added: string | null) => void;
}

/** What happens in the scene, to read until the author wants to write. */
function Precis({ story, change, scene, isWriting, onWrite, onNote }: PrecisProps) {
  const { id, precis, prompt } = scene;
  const name = sceneTitle(scene);
  const names = useSceneNames({ story, change }, scene);
  const area = useRef<HTMLDivElement>(null);
  const finder = useRef<PassageFinder>(null);
  useEffect(() => {
    const field = isWriting && area.current?.querySelector<HTMLElement>('[role="textbox"]');
    if (!field) return;
    field.focus();
    // To go on after what is there.
    getSelection()?.selectAllChildren(field);
    getSelection()?.collapseToEnd();
  }, [isWriting]);

  const [linking, setLinking] = useState<SelectedPassage | null>(null);
  const afterLinking = useAfterClosing(linking !== null);

  const placeholder = prompt.trim() === "" ? "What happens in this scene?" : prompt;
  return (
    <div ref={area} className={styles.precis}>
      {linking && (
        <LinkPassage
          story={story}
          change={change}
          scene={scene}
          selected={linking}
          onLinked={(added) => {
            afterLinking(() => onNote(added));
            setLinking(null);
          }}
          onClose={() => setLinking(null)}
        />
      )}
      <h3>Précis</h3>
      {isWriting ? (
        <RichTextEditor
          label={`Précis of ${name}`}
          size="note"
          placeholder={placeholder}
          value={precis}
          onChange={(words, named) =>
            attempt(story, change, (now) => writeScene(now, id, { precis: words }, named))
          }
          names={names}
          passages={{
            notes: notesOn(story, scene),
            known: highlightIds(story, id),
            selected: null,
            onSelect: () => onNote(null),
            onAdd: (passage) => {
              const edit = attempt(story, change, (now) => addNote(now, id, "precis", passage));
              if (edit.ok) onNote(edit.thing.id);
            },
            onLinkIdea: (passage) => setLinking({ field: "precis", passage }),
            finder,
          }}
        />
      ) : (
        <>
          <button type="button" aria-label={`Edit the précis of ${name}`} onClick={onWrite}>
            Edit
          </button>
          {/* The button does the same. */}
          {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
          <div
            data-part="precis"
            className={styles.read}
            onClick={() => {
              // Marking words to copy them isn't a wish to write.
              if (getSelection()?.isCollapsed !== false) onWrite();
            }}
          >
            {precis === "" ? (
              <p className={styles.quiet}>{placeholder}</p>
            ) : (
              <FormattedText text={precis} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

interface PassageNotesProps extends DetailedCardProps {
  readonly isOpen: boolean;
  readonly onTurn: () => void;
  /** The note that was just added, by the id of its passage. */
  readonly newNote: string | null;
}

/** The notes on passages of the scene. Each is an idea. */
function PassageNotes({ story, change, scene, onOpen, newNote, ...fold }: PassageNotesProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (newNote === null) return;
    const note = list.current?.querySelector(`[data-note-of-card="${CSS.escape(newNote)}"]`);
    note?.querySelector<HTMLElement>('[role="textbox"]')?.focus();
  }, [newNote]);

  const notes = notesOn(story, scene);
  if (notes.length === 0) return null;
  return (
    <FoldedPart name={`Notes on passages (${notes.length})`} {...fold}>
      <ul ref={list} className={styles.notes}>
        {notes.map(({ idea: { id, text }, passage: { id: passageId, words: quoted }, place }) => {
          const passage = `“${quoted}”`;
          return (
            <li key={passageId} data-note-of-card={passageId}>
              <button
                type="button"
                title="Show it in the Scene Inspector"
                onClick={() => onOpen(scene.id, passageId)}
              >
                {passage}
                {!place && " · passage gone"}
              </button>
              <RichTextEditor
                label={`Note on ${passage}`}
                size="note"
                tools="late"
                value={text}
                onChange={(words) =>
                  attempt(story, change, (now) => editIdea(now, id, { text: words }))
                }
              />
              <WebLinks text={toPlainText(text)} />
            </li>
          );
        })}
      </ul>
    </FoldedPart>
  );
}

interface FoldedPartProps {
  readonly name: string;
  /** Whether there is something in it, which shows while it is folded. */
  readonly hasMore?: boolean;
  readonly isOpen: boolean;
  readonly onTurn: () => void;
  readonly children: ReactNode;
}

function FoldedPart({ name, hasMore = false, isOpen, onTurn, children }: FoldedPartProps) {
  const id = useId();
  return (
    <div className={styles.fold}>
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          aria-label={hasMore ? `${name}, has notes` : undefined}
          onClick={onTurn}
        >
          <span aria-hidden="true">{isOpen ? "▾" : "▸"}</span> {name}
          {hasMore && <span aria-hidden="true"> ●</span>}
        </button>
      </h3>
      {isOpen && <div id={id}>{children}</div>}
    </div>
  );
}
