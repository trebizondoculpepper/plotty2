import { LinkPassage, type SelectedPassage } from "../../ui/LinkPassage.tsx";
import type { SelectedProse } from "../../editor/selectedProse.ts";
import { moveProse } from "../../model/moveProse.ts";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { MoveProse } from "./MoveProse.tsx";
import { activeIdeas } from "../../model/ideas.ts";
import { placedIn } from "../../model/placement.ts";
import { tagWords } from "../../model/tags.ts";
import { createPortal, flushSync } from "react-dom";
import {
  use,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { readingOf, type ReadScene } from "../../model/reading.ts";
import { addScene, type Story, type Tag } from "../../model/story.ts";
import { hasTag } from "../../model/tagFilter.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { useHeight } from "../../ui/useHeight.ts";
import { isLeftBehind, useTopHeight } from "../../ui/useTopHeight.ts";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { sceneInText } from "../../ui/sceneOnPage.ts";
import { count } from "../../ui/words.ts";
import { FOLLOWED_ID } from "../../ui/followedId.ts";
import type { ViewProps } from "../../view.ts";
import type { NoteChoice } from "../../state/inspectors.ts";
import type { PassageFinder } from "../../editor/RichTextEditor.tsx";
import {
  addNote,
  highlightIds,
  moveNote,
  notesOn,
  type PassageField,
} from "../../model/passages.ts";
import { Said } from "../../ui/Said.tsx";
import { useHint } from "../../ui/useHint.ts";
import { useSaid } from "../../ui/useSaid.ts";
import { Contents } from "./Contents.tsx";
import { Draft, type NotesInText } from "./Draft.tsx";
import { Edge } from "./Edge.tsx";
import { FindReplace } from "./FindReplace.tsx";
import { focusNote } from "../../windows/focusNote.ts";
import { MarginNotes, type MarginNotesProps } from "../../windows/MarginNotes.tsx";
import { TextNotesContext, type OpenText } from "../../windows/textNotes.ts";
import { useAtRest } from "../../windows/useAtRest.ts";
import { atRest, placeOfNotes, type NotesPlace } from "../../state/noteWindows.ts";
import { MovableNotes } from "./MovableNotes.tsx";
import styles from "./Text.module.css";
import { TextSettings } from "./TextSettings.tsx";
import { useLook, type Look } from "./useLook.ts";
import { useSmallPage } from "./useSmallPage.ts";
import { useContentsWidth } from "./useContentsWidth.ts";
import { useFinding } from "./useFinding.ts";
import { useIsWide } from "./useIsWide.ts";
import { useRead } from "./useRead.ts";
import { useSamePlace } from "./useSamePlace.ts";
import { divisionOf, isImplicit } from "../../model/storyKind.ts";

const sceneOfNote = (story: Story, id: string) =>
  story.ideas.flatMap(({ passages }) => passages).find((each) => each.id === id)?.scene ?? null;

/** Whether a panel lies over the text. The styles decide that by the room between the docks. */
function liesOverText(panel: string): boolean {
  const element = document.getElementById(panel);
  return element !== null && getComputedStyle(element).position === "fixed";
}

/** How wide the page has to be for notes beside the text, in pixels. */
const BESIDE_FROM = 880;

/** The story on one page, to read and to write from beginning to end. */
export function Text(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { followed, onFollow } = props;
  const followedId = followed?.id ?? null;
  const { chapters, words } = useMemo(
    () => readingOf(story, chosenChapters, followedId),
    [story, chosenChapters, followedId],
  );
  const page = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const barHeight = useHeight(bar);
  const [hasContents, switchContents] = useSwitch("contents", false);
  const [width, setWidth] = useContentsWidth();
  const contents = useId();
  const contentsButton = useRef<HTMLButtonElement>(null);
  /** The scene can be one that doesn't show in the text. */
  const focusScene = (id: string) => {
    flushSync(showBar);
    (sceneInText(id) ?? contentsButton.current)?.focus({ preventScroll: true });
  };
  const findPanel = useId();
  const findButton = useRef<HTMLButtonElement>(null);
  const [isFinding, setIsFinding] = useState(false);
  const finding = useFinding(story, current, isFinding);
  // They have the same place, and the contents come back there.
  const panel = isFinding ? "find" : hasContents ? "contents" : null;
  // Reading starts below it.
  const topHeight = useTopHeight();
  const top = topHeight ?? 0;
  const isPlaced = placedIn(story);
  const unplaced = story.scenes.filter(
    (scene) => !isPlaced(scene) && (followedId === null || hasTag(scene, followedId)),
  ).length;

  // The scenes of a tag are read from the first.
  const start = useRef(followed ? null : current);
  useLayoutEffect(() => {
    const id = start.current;
    // Once, and only when the top has its height.
    if (id === null || topHeight === null) return;
    start.current = null;
    if (isLeftBehind(topHeight)) return;
    const scene = page.current?.querySelector(`[data-reads="${CSS.escape(id)}"]`);
    scene?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [topHeight]);

  const choices = useLook();
  const { look } = choices;
  const [isAway, showBar] = useAway();
  // With chapters of the author’s own, each has a button for its first scene.
  const isEmpty =
    (chapters.length === 0 || isImplicit(story)) &&
    chapters.every(({ scenes }) => scenes.length === 0);
  const [read, go] = useRead(page, top, panel === "contents", followedId);
  const column = useRef<HTMLDivElement>(null);
  const isBeside = useIsWide(column, BESIDE_FROM);
  const outside = use(TextNotesContext);
  const { list } = outside;
  const isOut = list !== null;
  /** All notes are in the list, and not only those on one scene, which the list draws itself. */
  const isWhole = isOut && list.id === null;
  const [ownNote, setOwnNote] = useState<NoteChoice | null>(null);
  const listedNote = useAtRest(list?.note ?? null);
  const [before, setBefore] = useState(list);
  if (before !== list) {
    setBefore(list);
    // The note that is open goes with them, and stands at its passage in the margin.
    if (!list) setOwnNote(ownNote ?? atRest(before?.note ?? null));
    else if (!before) setOwnNote(null);
  }
  const note = isOut ? listedNote : ownNote;
  const setNote = (choice: NoteChoice | null) => {
    if (isOut) outside.onChoose(choice, choice && sceneOfNote(story, choice.id));
    else setOwnNote(choice);
  };
  // A note that closes can have had room above the line that is read.
  const settle = useSamePlace(
    page,
    story,
    followedId,
    JSON.stringify([look, note === null, isOut]),
    top,
  );
  const hasRoom = useSmallPage(outside, (id) => {
    // Another note can be open in the margin, and goes on.
    if (id === null) return;
    const choice: NoteChoice = { id, why: "note" };
    flushSync(() => {
      // A list that isn't kept is gone by now.
      if (list?.isKept) outside.onChoose(choice, sceneOfNote(story, id));
      else setOwnNote(choice);
    });
    if (document.activeElement !== document.body) return;
    // The note doesn't show, as its scene or all notes are hidden.
    focusScene(sceneOfNote(story, id) ?? "");
  });
  const chooseNote = (choice: NoteChoice | null) => {
    // A click on its highlight leaves the caret in the text.
    if (choice && choice.why !== "highlight" && outside.isDetached(choice.id)) {
      outside.onFocus(choice.id);
      return;
    }
    settle();
    setNote(choice);
  };
  function detachNote(id: string) {
    chooseNote(null);
    outside.onDetach?.(id);
  }
  const sceneParts = useRef(new Map<string, SceneParts>());
  const [said, setSaid] = useSaid();
  const [moving, setMoving] = useState<{
    readonly id: string;
    readonly chosen: SelectedProse;
  } | null>(null);
  const losing = story.scenes.find(({ id }) => id === moving?.id);
  const afterMoving = useAfterClosing(moving !== null);
  /** The scenes with notes that aren’t resolved. */
  const noted = useMemo(
    () => new Set(activeIdeas(story).flatMap(({ passages }) => passages.map(({ scene }) => scene))),
    [story],
  );
  /** For each scene, the last note above its own on the page. */
  const notesAbove = useMemo(() => {
    const above = new Map<string, string | null>();
    let last: string | null = null;
    for (const { scene } of chapters.flatMap(({ scenes }) => scenes)) {
      above.set(scene.id, last);
      if (noted.has(scene.id))
        last = shownNotes(notesOn(story, scene), look).at(-1)?.passage.id ?? last;
    }
    return above;
  }, [chapters, noted, story, look]);
  /** Those whose notes show, in the order of the page. */
  const withNotes = useMemo(
    () =>
      chapters
        .flatMap(({ scenes }) => scenes.map(({ scene }) => scene))
        .filter(({ id }) => noted.has(id))
        .filter((scene) => shownNotes(notesOn(story, scene), look).length > 0),
    [chapters, noted, story, look],
  );
  const gear = useRef<HTMLButtonElement>(null);
  const afterFloating = useAfterClosing(isOut);

  /** Puts all notes back into the margin. */
  function returnNotes(close: () => void) {
    settle();
    // What gets the focus is in it.
    showBar();
    afterFloating(() => gear.current?.focus({ preventScroll: true }));
    close();
  }

  // Without a note to show the list goes, and comes back to its place with them.
  const { aside } = outside;
  const shows = (one: typeof list) =>
    one !== null && look.hasNotes && (one.id !== null || withNotes.length > 0);
  const isPointless = isOut && !shows(list);
  const putAside = useEffectEvent(outside.onPutAside);
  useEffect(() => {
    if (isPointless) putAside();
  }, [isPointless]);
  // A list that is collapsed, or has one scene, can't show each note. It waits for the open one.
  const wouldHide = note !== null && aside !== null && (aside.isCollapsed || aside.id !== null);
  // One that is kept has the dock at the bottom, and needs no room.
  const fits = hasRoom || aside?.isKept === true;
  const isDue = fits && !isOut && shows(aside) && !wouldHide;
  const putBack = useEffectEvent(() => {
    settle();
    outside.onPutBack(atRest(note));
  });
  useEffect(() => {
    if (isDue) putBack();
  }, [isDue]);

  const whyNot = look.isProseOnly
    ? "Prose only hides the notes."
    : !look.hasNotes
      ? "The notes are hidden."
      : !hasRoom
        ? "This window is too small for it."
        : !isOut && withNotes.length === 0
          ? "The text has no notes yet."
          : null;
  const position = list ?? aside;

  function placeNotes(place: NotesPlace | "margin") {
    settle();
    if (place === "margin") outside.onEndList();
    else outside.onPlace(place, atRest(note));
  }

  // The list goes on with these in the other views.
  const tellListed = useEffectEvent(() =>
    outside.onListed({ scenes: withNotes.map(({ id }) => id), hasPrecis: look.hasPrecis }),
  );
  useEffect(() => tellListed(), [withNotes, look.hasPrecis]);

  const goToNote: OpenText["goTo"] = (scene, of) => {
    const parts = sceneParts.current.get(scene.id);
    // The scene can be one that doesn't show in the text.
    const isHidden = of.place?.field === "precis" && !look.hasPrecis;
    if (parts && !isHidden) parts.goTo(of);
    else onOpen(scene.id, of.passage.id);
  };

  useEffect(() =>
    outside.connect({
      goTo: goToNote,
      reattach(scene, id) {
        const parts = sceneParts.current.get(scene.id);
        return parts ? parts.reattach(id) : "Its scene isn’t in the text now";
      },
      takeBack(scene, of, close) {
        const { id } = of.passage;
        settle();
        flushSync(() => {
          close();
          // A click on its highlight chose it, and it would open in the margin.
          if (note?.id === id) setNote(null);
        });
        const parts = sceneParts.current.get(scene.id);
        if (parts) focusNote(id, scene.id, top + barHeight, () => parts.goTo(of));
        else focusScene(scene.id);
      },
      takeAllBack: returnNotes,
      onGone(scene, words) {
        setNote(null);
        setSaid(words);
        focusScene(scene);
      },
    }),
  );

  // From a window with a note, in another view. The page is where it starts by then.
  const { wanted } = outside;
  const goToWanted = useEffectEvent(() => {
    const scene = story.scenes.find(({ id }) => id === wanted?.scene);
    const of = scene && notesOn(story, scene).find(({ passage }) => passage.id === wanted?.id);
    if (scene && of) goToNote(scene, of);
    outside.onWent();
  });
  const hasBegun = topHeight !== null;
  useEffect(() => {
    if (wanted && hasBegun) goToWanted();
  }, [wanted, hasBegun]);

  function goTo(id: string, withKeys = false) {
    onCurrent(id);
    // Without a word in the text there is nowhere to go to.
    if (!go(id)) {
      onOpen(id);
      return;
    }
    if (liesOverText(contents)) closeContents();
    // A mouse leaves the text as it is, since the focus shows the title.
    if (withKeys) sceneInText(id)?.focus({ preventScroll: true });
  }

  function closeContents() {
    switchContents();
    contentsButton.current?.focus({ preventScroll: true });
  }

  function closeFinding() {
    setIsFinding(false);
    findButton.current?.focus({ preventScroll: true });
  }

  const inText = useMemo(
    () => new Set(chapters.flatMap(({ scenes }) => scenes.map(({ scene }) => scene.id))),
    [chapters],
  );

  function add(chapter = story.chapters.find(({ id }) => isChapterShown(chosenChapters, id))?.id) {
    const edit = attempt(story, change, (now) => addScene(now, chapter ?? null));
    if (edit.ok) onOpen(edit.thing.id);
  }

  const offset: CSSProperties & Record<"--top" | "--tools-top" | "--contents", string> = {
    "--top": `${top}px`,
    // The bar can still be further down than where it stays.
    "--tools-top": isAway ? `${top}px` : "anchor(bottom)",
    "--contents": `${width}px`,
  };
  return (
    <div ref={page} className={styles.view} style={offset}>
      <div ref={bar} className={styles.bar} data-away={isAway}>
        <button
          ref={contentsButton}
          type="button"
          aria-expanded={panel === "contents"}
          aria-controls={panel === "contents" ? contents : undefined}
          onClick={() => {
            setIsFinding(false);
            if (!isFinding || !hasContents) switchContents();
          }}
        >
          Contents
        </button>
        <button
          ref={findButton}
          type="button"
          data-finds
          aria-expanded={isFinding}
          aria-controls={isFinding ? findPanel : undefined}
          onClick={() => setIsFinding(!isFinding)}
        >
          Find and Replace
        </button>
        <span>Total {count(words, "word")}</span>
        {unplaced > 0 && (
          <span className={styles.outside}>
            {count(unplaced, "unplaced scene")} {unplaced === 1 ? "isn’t" : "aren’t"} part of it
          </span>
        )}
        <div className={styles.gear} data-places-notes={withNotes.length > 0}>
          <TextSettings
            gear={gear}
            choices={choices}
            position={position ? placeOfNotes(position) : "margin"}
            whyNot={whyNot}
            onPosition={placeNotes}
            many={divisionOf(story).many}
            onTurn={() => setNote(null)}
          />
        </div>
      </div>
      <ScenePlaces story={story} faded={filter.faded} />
      {moving && losing && (
        <MoveProse
          story={story}
          scene={losing}
          chosen={moving.chosen}
          onMove={(prose, to, words) => {
            if (!attempt(story, change, (now) => moveProse(now, losing.id, prose, to)).ok) return;
            setNote(null);
            setSaid(words);
            // Not in the text, whose own Undo knows nothing of this.
            afterMoving(() => sceneInText(losing.id)?.focus({ preventScroll: true }));
            setMoving(null);
          }}
          onClose={() => {
            afterMoving(() => focusMainText(losing.id));
            setMoving(null);
          }}
        />
      )}
      <div className={styles.columns} data-contents={panel !== null}>
        {isFinding && (
          <>
            <FindReplace
              id={findPanel}
              story={story}
              change={change}
              onOpen={onOpen}
              onInspectIdea={props.onInspectIdea}
              finding={finding}
              isOnPage={(scene, field) =>
                inText.has(scene) && (field === "text" || (field === "precis" && look.hasPrecis))
              }
              covered={top + barHeight}
              onLeave={() => {
                if (liesOverText(findPanel)) closeFinding();
              }}
              onClose={closeFinding}
            />
            <Edge of="Find and Replace" width={width} controls={findPanel} onWidth={setWidth} />
          </>
        )}
        {panel === "contents" && (
          <>
            <Contents
              id={contents}
              story={story}
              change={change}
              undo={undo}
              chosenChapters={chosenChapters}
              followed={followed}
              onOpen={onOpen}
              read={read}
              onRead={goTo}
              onClose={closeContents}
              width={width}
              onWidth={setWidth}
            />
            <Edge of="the contents" width={width} controls={contents} onWidth={setWidth} />
          </>
        )}
        <div ref={column} className={styles.page}>
          <Said>{said}</Said>
          {followed && (
            <Followed
              tag={followed}
              scenes={chapters.reduce((sum, { scenes }) => sum + scenes.length, 0)}
              isPart={chosenChapters.length > 0}
              many={divisionOf(story).many}
              onEnd={() => onFollow(null)}
            />
          )}
          {chapters.length === 0 && followed ? null : isEmpty ? (
            <div className={styles.nothing}>
              <p>No scenes to write yet.</p>
              <button type="button" onClick={() => add()}>
                + Add scene
              </button>
            </div>
          ) : (
            <article
              aria-label="The story"
              data-part="paper"
              data-margin={isBeside && withNotes.length > 0 && !isOut}
              data-prose-only={look.isProseOnly}
              className={styles.book}
            >
              {chapters.map(({ chapter, scenes }) => (
                <section key={chapter.id} aria-label={chapterTitle(chapter, story)}>
                  {followed || !isImplicit(story) ? (
                    <h2>{chapterTitle(chapter, story)}</h2>
                  ) : (
                    // The titles of scenes are below it for a screen reader.
                    <h2 className={styles.unseen}>The story</h2>
                  )}
                  {scenes.map((each, i) => (
                    <SceneText
                      key={each.scene.id}
                      {...each}
                      isFirst={i === 0}
                      look={look}
                      story={story}
                      change={change}
                      onOpen={onOpen}
                      onIdea={props.onIdea}
                      hasNotes={noted.has(each.scene.id)}
                      noteAbove={notesAbove.get(each.scene.id) ?? null}
                      note={note}
                      onNote={chooseNote}
                      isBeside={isBeside && look.hasNotes}
                      stand={isOut && !isWhole ? "elsewhere" : outside.listBody ? "list" : "margin"}
                      isDetached={outside.isDetached}
                      onDetached={outside.onFocus}
                      onDetach={outside.onDetach && detachNote}
                      parts={sceneParts}
                      onSaid={setSaid}
                      onMove={(id, chosen) => setMoving({ id, chosen })}
                      onCurrent={onCurrent}
                      covered={top + barHeight}
                      isDimmed={filter.faded.has(each.scene.id)}
                    />
                  ))}
                  {scenes.length === 0 && (
                    <div className={styles.none}>
                      <p>No scenes yet.</p>
                      <button
                        type="button"
                        aria-label={`+ Add scene to ${chapterTitle(chapter, story)}`}
                        onClick={() => add(chapter.id)}
                      >
                        + Add scene
                      </button>
                    </div>
                  )}
                </section>
              ))}
            </article>
          )}
        </div>
      </div>
      {isWhole &&
        outside.listBody &&
        createPortal(
          withNotes.map((scene) => (
            <section key={scene.id}>
              <h3>{sceneTitle(scene)}</h3>
              <div data-notes-of={scene.id} />
            </section>
          )),
          outside.listBody,
        )}
    </div>
  );
}

interface FollowedProps {
  readonly tag: Tag;
  /** How many there are to read. */
  readonly scenes: number;
  /** Whether only some chapters show. */
  readonly isPart: boolean;
  /** The word for chapters. */
  readonly many: string;
  readonly onEnd: () => void;
}

/** Says why most of the story is missing, and again when an edit changes how much. */
function Followed({ tag, scenes, isPart, many, onEnd }: FollowedProps) {
  const name = tagWords(tag);
  return (
    <section
      id={FOLLOWED_ID}
      aria-label="Following a tag"
      tabIndex={-1}
      className={styles.followed}
    >
      <output>
        {scenes > 0
          ? `Only ${count(scenes, "scene")} tagged ${name}, in story order`
          : isPart
            ? `No scene of the chosen ${many} is tagged ${name}.`
            : `No placed scene is tagged ${name} yet.`}
      </output>
      <button type="button" onClick={onEnd}>
        Show the whole story
      </button>
    </section>
  );
}

/** What a note in a window of its own needs of its scene in the text. */
interface SceneParts {
  /** Takes the focus to the passage of a note, or to the text if it is gone. */
  readonly goTo: (note: Notes[number]) => void;
  /** Attaches a note to what is selected, or says why not. */
  readonly reattach: (id: string) => string | null;
}

interface SceneTextProps
  extends
    ReadScene,
    Pick<ViewProps, "story" | "change" | "onOpen" | "onIdea" | "onCurrent">,
    Pick<MarginNotesProps, "isDetached" | "onDetached" | "onDetach"> {
  /** Where each scene puts its own, by its id. */
  readonly parts: RefObject<Map<string, SceneParts>>;
  /** The first of its chapter. */
  readonly isFirst: boolean;
  readonly look: Look;
  readonly hasNotes: boolean;
  /** The last note above those of this scene. */
  readonly noteAbove: string | null;
  /** The note that is open on the page, in whichever scene. */
  readonly note: NoteChoice | null;
  readonly onNote: (choice: NoteChoice | null) => void;
  readonly isBeside: boolean;
  /** In the margin or below the text, in the list of all notes, or drawn by the list of one scene. */
  readonly stand: "margin" | "list" | "elsewhere";
  readonly onSaid: (words: string) => void;
  /** Asks where words of its main text should go. */
  readonly onMove: (scene: string, chosen: SelectedProse) => void;
  readonly covered: number;
  readonly isDimmed: boolean;
}

const FIELD_PARTS = { text: "draft", precis: "precis" } as const;

function focusWriting(scene: string, field: PassageField) {
  sceneInText(scene)
    ?.closest("[data-reads]")
    ?.querySelector<HTMLElement>(`[data-${FIELD_PARTS[field]}] [role=textbox]`)
    ?.focus();
}

function focusMainText(scene: string) {
  focusWriting(scene, "text");
}

type Notes = ReturnType<typeof notesOn>;

const NO_NOTES: Notes = [];

/** Those that the author lets show. One on a précis stands beside nothing without it. */
function shownNotes(notes: Notes, { hasNotes, hasPrecis }: Look): Notes {
  if (!hasNotes) return NO_NOTES;
  return hasPrecis ? notes : notes.filter(({ place }) => place?.field !== "precis");
}

/** A scene with its title, its précis and its main text, and the notes on both. */
function SceneText(props: SceneTextProps) {
  const { scene, hasPrecis, link, isDimmed, onOpen, onCurrent, covered, story, change } = props;
  const { hasNotes, note, onNote, isBeside, onSaid, look, isFirst } = props;
  const title = sceneTitle(scene);
  const { ideas } = story;
  const notes = useMemo(
    () => (hasNotes ? notesOn({ ideas }, scene) : NO_NOTES),
    [hasNotes, ideas, scene],
  );
  const known = useMemo(() => highlightIds({ ideas }, scene.id), [ideas, scene.id]);
  const chosen = notes.some(({ passage }) => passage.id === note?.id) ? note : null;
  // One that was just made shows also where the others don't.
  const shown = look.hasNotes
    ? shownNotes(notes, look)
    : notes.filter(({ passage: { id } }) => id === chosen?.id && !props.isDetached(id));
  const [room, setRoom] = useState(0);
  const [hint, showHint] = useHint();
  const text = useRef<PassageFinder>(null);
  const precis = useRef<PassageFinder>(null);
  const finders = { text, precis };
  /** The editor of a text that shows. */
  const finderOf = (field: PassageField) =>
    field === "precis" && !look.hasPrecis ? null : finders[field].current;
  /** Where the author wrote or selected last. */
  const lastField = useRef<PassageField>("text");
  /** The précis has the focus. It stays then, even without a word. */
  const [isInPrecis, setIsInPrecis] = useState(false);

  function writingIn(field: PassageField) {
    lastField.current = field;
    setIsInPrecis(field === "precis");
    onCurrent(scene.id);
  }

  function reattach(id: string): string | null {
    const field = lastField.current;
    const passage = finderOf(field)?.find() ?? "Highlight some text first";
    if (typeof passage === "string") return passage;
    if (attempt(story, change, (now) => moveNote(now, id, field, passage)).ok)
      onSaid("Note attached.");
    return null;
  }

  const goToPassage: SceneParts["goTo"] = ({ passage, place }) => {
    if (!place || !finderOf(place.field)?.goTo(passage.id)) focusMainText(scene.id);
  };

  const { parts } = props;
  useEffect(() => {
    const all = parts.current;
    all.set(scene.id, { goTo: goToPassage, reattach });
    return () => {
      all.delete(scene.id);
    };
  });

  const focusText = () => focusMainText(scene.id);
  const [linking, setLinking] = useState<SelectedPassage | null>(null);
  const afterLinking = useAfterClosing(linking !== null);
  const passages: NotesInText = {
    notes: shown,
    known,
    selected: chosen?.id ?? null,
    hasWindow: notes.some(({ passage }) => props.isDetached(passage.id)),
    room: isBeside || room === 0 ? 0 : room + 16,
    onSelect: (id, withKeys) => onNote({ id, why: withKeys ? "note" : "highlight" }),
    onAdd(field, passage) {
      const edit = attempt(story, change, (now) => addNote(now, scene.id, field, passage));
      if (edit.ok) onNote({ id: edit.thing.id, why: "new" });
    },
    onLinkIdea: (field, passage) => setLinking({ field, passage }),
    onMove: (words) => props.onMove(scene.id, words),
  };
  const draft = { story, change, scene, covered, passages };
  const anchor: CSSProperties & Record<"--scene", string> = { "--scene": `--scene-${scene.id}` };
  const doing = useId();
  const open = () => onOpen(scene.id);
  return (
    // A click anywhere in it is about this scene, and the fields do the same for the keys.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- everything in it can be reached with keys
    <div
      data-reads={scene.id}
      data-dimmed={isDimmed}
      className={styles.scene}
      style={anchor}
      onClick={() => onCurrent(scene.id)}
    >
      <div className={styles.head} data-first={isFirst}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the button beside it does the same */}
        <h3 tabIndex={-1} aria-describedby={placeId(scene.id)} onDoubleClick={open}>
          {look.isProseOnly ? (
            <>
              <span className={styles.unseen}>{title}</span>
              {!isFirst && <span aria-hidden="true">* * *</span>}
            </>
          ) : (
            title
          )}
        </h3>
        {link && !look.isProseOnly && (
          <span id={doing}>
            {[`Intensity ${String(link.intensity).replace("-", "−")}`, link.role]
              .filter((part) => part !== "")
              .join(" · ")}
          </span>
        )}
        {!look.isProseOnly && (
          <button
            type="button"
            aria-label={`Scene Inspector, ${title}`}
            aria-describedby={link ? `${doing} ${placeId(scene.id)}` : placeId(scene.id)}
            onClick={open}
          >
            Scene Inspector
          </button>
        )}
      </div>
      {(hasPrecis || isInPrecis) && (
        // Hidden and not left out, since its editor knows what Undo takes back.
        <div data-precis hidden={!look.hasPrecis} className={styles.precis}>
          <h4>Précis</h4>
          <Draft
            {...draft}
            field="precis"
            finder={precis}
            onWriting={() => writingIn("precis")}
            onLeave={() => setIsInPrecis(false)}
          />
        </div>
      )}
      <div data-draft>
        <Draft {...draft} field="text" finder={text} onWriting={() => writingIn("text")} />
      </div>
      {linking && (
        <LinkPassage
          story={story}
          change={change}
          scene={scene}
          selected={linking}
          onLinked={(id, words) => {
            onSaid(words);
            afterLinking(() => onNote({ id, why: "new" }));
            setLinking(null);
          }}
          onClose={() => {
            afterLinking(() => focusWriting(scene.id, linking.field));
            setLinking(null);
          }}
        />
      )}
      {shown.length > 0 && props.stand !== "elsewhere" && (
        <MovableNotes scene={scene.id} isFloating={props.stand === "list"}>
          <MarginNotes
            story={story}
            change={change}
            notes={shown}
            after={look.hasNotes ? props.noteAbove : null}
            chosen={chosen}
            onChoose={onNote}
            onPassage={goToPassage}
            isBeside={isBeside}
            isFloating={props.stand === "list"}
            hasButtons={look.hasNotes}
            covered={covered}
            onRoom={setRoom}
            onOpenInIdeas={props.onIdea}
            onReattach={(id) => {
              const problem = reattach(id);
              if (problem !== null) showHint(problem);
            }}
            onGone={(words) => {
              onNote(null);
              onSaid(words);
              focusText();
            }}
            hint={hint}
            scene={scene.id}
            where={title}
            isDetached={props.isDetached}
            onDetached={props.onDetached}
            onDetach={props.onDetach}
          />
        </MovableNotes>
      )}
    </div>
  );
}

/** Whether the author is reading on, and the bar is only in the way. Gives a function that brings it back. */
function useAway(): readonly [boolean, () => void] {
  const [isAway, setIsAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    // The view goes to a scene by itself as it opens, which isn't reading on.
    let hasBegun = false;
    const begin = () => {
      hasBegun = true;
    };
    const onScroll = () => {
      const now = window.scrollY;
      // Nor is what the Text settings do to the page behind them.
      if (!hasBegun || document.querySelector("dialog:modal")) {
        last = now;
        return;
      }
      // A finger is never quite still.
      if (Math.abs(now - last) < 4) return;
      setIsAway(now > last);
      last = now;
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      begin();
      if (key === "Tab") setIsAway(false);
    };
    const moves = ["wheel", "touchmove", "pointerdown"] as const;
    for (const move of moves) window.addEventListener(move, begin, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      for (const move of moves) window.removeEventListener(move, begin);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  return [isAway, () => setIsAway(false)];
}
