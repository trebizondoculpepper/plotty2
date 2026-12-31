import { placedIn } from "../../model/placement.ts";
import { colorWords } from "../../theme/palettes.ts";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import {
  isChapterShown,
  shownScenes,
  moveChapter,
  splitChapterAt,
  type ChapterOnTrack,
  type ChapterSpot,
} from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { addSceneAt, storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import { chapterTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { keysAreTaken, scrollsSideways } from "../../ui/keys.ts";
import { ownPaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { addWords, chapterMoveWords } from "../../ui/sceneMoves.ts";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { useAbove } from "../../ui/useAbove.ts";
import { useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import { ChapterColumn, UnplacedColumn } from "./Column.tsx";
import styles from "./Overview.module.css";
import { divisionOf } from "../../model/storyKind.ts";
import { useSaid } from "../../ui/useSaid.ts";

/** How far an arrow key scrolls the board, in pixels. */
const STEP = 60;
/** Below this width, the unplaced scenes start folded, to leave room for a chapter. */
const NARROW = 600;
const UNPLACED = "";

/** A board with a column for each chapter, and one for the unplaced scenes. */
export function Overview(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, onSelected } = props;
  const [folded, setFolded] = useState<readonly string[]>(() =>
    window.innerWidth < NARROW ? [UNPLACED] : [],
  );
  const [said, setSaid] = useSaid();
  const board = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const above: CSSProperties & Record<"--above", string> = { "--above": `${useAbove(frame)}px` };
  const chapters = story.chapters.filter(({ id }) => isChapterShown(chosenChapters, id));
  const canFold = chapters.length > 1;
  const isFolded = (id: string) => folded.includes(id) && (canFold || id === UNPLACED);
  const scenes = storyOrder(story);
  const colors = quarters(story);
  const isPlaced = placedIn(story);
  const isChosen = shownScenes(story, chosenChapters);
  const shown = scenes.filter(
    (scene) =>
      isChosen(scene) && !isFolded(isPlaced(scene) ? (scene.chapter ?? UNPLACED) : UNPLACED),
  );
  const selecting = useSelection({
    order: shown.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected,
  });

  const columnOf = (id: string) =>
    board.current?.querySelector<HTMLElement>(`[data-column="${CSS.escape(id)}"]`);

  // Only once the page has the column at its full width, or the new scene.
  const [goal, setGoal] = useState<{
    readonly column?: string;
    readonly scene?: string;
    readonly isEntered?: boolean;
  }>({});
  useLayoutEffect(() => {
    if (goal.column !== undefined) {
      const column = columnOf(goal.column);
      if (goal.isEntered) column?.querySelector<HTMLElement>("h2 button")?.focus();
      column?.scrollIntoView({ inline: "start", block: "nearest" });
    }
    if (goal.scene !== undefined) {
      const title = board.current?.querySelector<HTMLTextAreaElement>(
        `[data-scene="${CSS.escape(goal.scene)}"] textarea`,
      );
      title?.focus();
      title?.select();
    }
  }, [goal]);

  // A heading that moves can lose the focus.
  const moved = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (moved.current === null) return;
    columnOf(moved.current)?.querySelector<HTMLElement>("h2 button")?.focus();
    moved.current = null;
  }, [story]);

  const onArrow = useEffectEvent((event: KeyboardEvent) => {
    const by = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key];
    if (by === undefined || event.defaultPrevented || keysAreTaken(event.target)) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (scrollsSideways(event.target)) return;
    event.preventDefault();
    board.current?.scrollBy({ left: by });
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onArrow(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const division = divisionOf(story);
  function fold(id: string) {
    setFolded(isFolded(id) ? folded.filter((other) => other !== id) : [...folded, id]);
  }

  /** The heading that was clicked, and what was folded before that. */
  const first = useRef<{ chapter: string; folded: readonly string[] } | null>(null);
  /** A double click opens the inspector. Its first click folds the column, which can take the heading from under the pointer. */
  function onClicks(event: MouseEvent) {
    const { target, detail } = event;
    if (detail === 2 && first.current) {
      event.stopPropagation();
      setFolded(first.current.folded);
      props.onOpenChapter(first.current.chapter);
    }
    const heading = detail === 1 && target instanceof Element ? target.closest("h2") : null;
    const chapter = heading?.closest<HTMLElement>("[data-column]")?.dataset.column;
    first.current = chapter === undefined ? null : { chapter, folded };
  }

  function jumpTo(id: string, isEntered: boolean) {
    setFolded(folded.filter((other) => other !== id));
    setGoal({ column: id, isEntered });
  }

  function add(spot: SceneSpot) {
    const edit = attempt(story, change, (now) => addSceneAt(now, spot));
    if (!edit.ok) return;
    selecting.select(edit.thing.id);
    setGoal({ scene: edit.thing.id });
    setSaid(addWords(edit.story, edit.thing));
  }

  function move(id: string, spot: ChapterSpot | ChapterOnTrack) {
    const edit = attempt(story, change, (now) => moveChapter(now, id, spot));
    if (!edit.ok || edit.story === story) return;
    setSaid(chapterMoveWords(edit.story, edit.thing));
  }

  function split(id: string) {
    const edit = attempt(story, change, (now) => splitChapterAt(now, id));
    if (!edit.ok) return;
    props.onShowChapter(edit.thing.id);
    setGoal({ column: edit.thing.id });
    const place = edit.story.chapters.indexOf(edit.thing) + 1;
    setSaid(
      `${chapterTitle(edit.thing, story)} made: ${division.one} ${place} of ${edit.story.chapters.length}.`,
    );
  }

  function step(id: string, by: 1 | -1) {
    const next = chapters[chapters.findIndex((chapter) => chapter.id === id) + by];
    if (!next) return;
    moved.current = id;
    move(id, by > 0 ? { after: next.id } : { before: next.id });
  }

  const { faded } = props.filter;
  const column = { story, change, selecting, colors, current, faded, onAdd: add };
  const inColumn = (id: string | null) => scenes.filter(({ chapter }) => chapter === id);
  return (
    <>
      <SceneActions
        story={story}
        change={change}
        undo={undo}
        selecting={selecting}
        onJotter={props.onSceneJotter}
        // The new chapter would have no column if it were outside the book.
        moreItems={({ id, chapter }) =>
          !isPlaced({ chapter }) || inColumn(chapter)[0].id === id
            ? []
            : [{ label: "Split here", run: () => split(id) }]
        }
        className={styles.overview}
      >
        {canFold && (
          <div className={styles.tools}>
            <button
              type="button"
              onClick={() => {
                setFolded(folded.filter((id) => id === UNPLACED));
                setSaid(`All ${division.many} are unfolded.`);
              }}
            >
              Expand all
            </button>
            <button
              type="button"
              onClick={() => {
                setFolded([
                  ...folded.filter((id) => id === UNPLACED),
                  ...story.chapters.map(({ id }) => id),
                ]);
                setSaid(`All ${division.many} are folded.`);
              }}
            >
              Collapse all
            </button>
            <select
              aria-label="Jump to..."
              value=""
              onChange={({ target }) => jumpTo(target.value, false)}
            >
              <option value="" disabled>
                Jump to...
              </option>
              {chapters.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapterTitle(chapter, story)}
                </option>
              ))}
            </select>
            <div className={styles.squares}>
              {chapters.map((chapter) => {
                const number = story.chapters.indexOf(chapter) + 1;
                const name = `${number}. ${chapterTitle(chapter, story)}`;
                return (
                  <button
                    key={chapter.id}
                    {...ownPaint(chapter.color)}
                    type="button"
                    aria-label={`${name}: go to this ${division.one}`}
                    title={[name, colorWords(chapter.color)].filter(Boolean).join(". ")}
                    onClick={() => jumpTo(chapter.id, true)}
                  >
                    {number}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <SceneMoves story={story} selected={selecting.selected} onMoveChapter={move}>
          <div ref={setFrame} className={styles.frame} style={above}>
            {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the bar above has the same */}
            <div
              ref={board}
              className={styles.board}
              data-only={!canFold}
              onClickCapture={onClicks}
            >
              {chapters.map((chapter) => (
                <ChapterColumn
                  key={chapter.id}
                  {...column}
                  chapter={chapter}
                  scenes={inColumn(chapter.id)}
                  isFolded={isFolded(chapter.id)}
                  onColor={() => props.onChapterColor(chapter.id)}
                  onChapterMenu={props.onChapterMenu}
                  onFold={canFold ? () => fold(chapter.id) : null}
                  onStep={(by) => step(chapter.id, by)}
                />
              ))}
            </div>
            <UnplacedColumn
              {...column}
              scenes={scenes.filter((scene) => !isPlaced(scene))}
              isFolded={isFolded(UNPLACED)}
              onFold={() => fold(UNPLACED)}
            />
          </div>
        </SceneMoves>
        <ScenePlaces story={story} faded={faded} />
        <output className={styles.said}>{said}</output>
      </SceneActions>
    </>
  );
}
