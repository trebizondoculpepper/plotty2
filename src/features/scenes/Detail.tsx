// A line of the list holds more than the words of an option.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { placedIn } from "../../model/placement.ts";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { isChapterShown, shownScenes } from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { addSceneAt, storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { chapterTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { ownPaint, type Paint } from "../../ui/paint.ts";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { ChapterMenuButton } from "../../ui/ChapterMenuButton.tsx";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { addWords } from "../../ui/sceneMoves.ts";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { Said } from "../../ui/Said.tsx";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { useAbove } from "../../ui/useAbove.ts";
import { useDropEnd } from "../../ui/useMovableScene.ts";
import { useSelection } from "../../ui/useSelection.ts";
import { useSizeOf } from "../../ui/useSizeOf.ts";
import { isLeftBehind, useTopHeight } from "../../ui/useTopHeight.ts";
import { inspectorHint } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { AddHere } from "./AddHere.tsx";
import styles from "./Detail.module.css";
import { DetailedCard } from "./DetailedCard.tsx";
import { SceneRow } from "./SceneRow.tsx";
import { useSaid } from "../../ui/useSaid.ts";

/** From this width there are two columns, until there is less than the second. */
const WIDE = 735;
const STILL_WIDE = 685;

interface DetailProps extends ViewProps {
  /** Shows a line for each scene, and else a card. */
  readonly isList: boolean;
  /** The chapters that are folded, by their ids. */
  readonly folded: readonly string[];
  readonly onFold: (ids: readonly string[], isFolded: boolean) => void;
}

/** The scenes under the headings of their chapters, in full or as a list. */
export function Detail(props: DetailProps) {
  const { story, change, undo, isList, chosenChapters, current, onCurrent, onOpen } = props;
  const { folded, onFold } = props;
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const { width } = useSizeOf(area);
  const [wasWide, setWasWide] = useState(false);
  const isWide = width >= (wasWide ? STILL_WIDE : WIDE);
  if (isWide !== wasWide) setWasWide(isWide);
  const [wantsUnplaced, setWantsUnplaced] = useState(false);
  const onlyUnplaced = wantsUnplaced && !isWide;
  const [writing, setWriting] = useState<string | null>(null);
  const topHeight = useTopHeight();
  const above = useAbove(area);

  const colors = quarters(story);
  const [said, setSaid] = useSaid();
  const scenes = storyOrder(story);
  const chapters = story.chapters.filter(({ id }) => isChapterShown(chosenChapters, id));

  const isPlaced = placedIn(story);
  const isChosen = shownScenes(story, chosenChapters);
  const isListed = (scene: Scene) => isChosen(scene) && !(onlyUnplaced && isPlaced(scene));
  const isShown = (scene: Scene) =>
    isListed(scene) && !(scene.chapter !== null && folded.includes(scene.chapter));
  const selecting = useSelection({
    order: scenes.filter(isShown).map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });

  // Once, and only when everything has its size.
  const [start] = useState(current);
  const goal = useRef(start);
  useLayoutEffect(() => {
    if (goal.current === null || width === 0 || topHeight === null) return;
    const scene = sceneOnPage(goal.current);
    goal.current = null;
    if (isLeftBehind(topHeight)) return;
    // The button that led here keeps the focus. A scene on the board is gone.
    if (document.activeElement === document.body) scene?.focus({ preventScroll: true });
    scene?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [width, topHeight]);

  const [added, setAdded] = useState<{ readonly id: string } | null>(null);
  useLayoutEffect(() => {
    if (!added) return;
    const scene = sceneOnPage(added.id);
    const title = scene?.querySelector("textarea");
    title?.focus({ preventScroll: true });
    title?.select();
    scene?.scrollIntoView({ block: "nearest" });
  }, [added]);

  function add(spot: SceneSpot) {
    const edit = attempt(story, change, (now) => addSceneAt(now, spot));
    if (!edit.ok) return;
    // A line has no field for the title, and the Scene Inspector does.
    if (isList) selecting.open(edit.thing.id);
    setAdded({ id: edit.thing.id });
    setSaid(addWords(edit.story, edit.thing));
  }

  const cardsOf = (own: readonly Scene[]) => {
    if (isList) {
      return own.map((scene) => (
        <SceneRow
          key={scene.id}
          story={story}
          scene={scene}
          selecting={selecting}
          quarter={colors.get(scene.id)}
          isCurrent={scene.id === current}
          isFaded={props.filter.faded.has(scene.id)}
          isStart={scene.id === start}
        />
      ));
    }
    return own.map((scene, i) => (
      <DetailedCard
        key={scene.id}
        story={story}
        change={change}
        onOpen={onOpen}
        onSceneColor={props.onSceneColor}
        scene={scene}
        before={own[i - 1]?.id}
        after={own[i + 1]?.id}
        quarter={colors.get(scene.id)}
        isCurrent={scene.id === current}
        isFaded={props.filter.faded.has(scene.id)}
        isStart={scene.id === start}
        isWriting={scene.id === writing}
        onWrite={() => setWriting(scene.id)}
        onCurrent={() => onCurrent(scene.id)}
        onAdd={add}
      />
    ));
  };
  const unplaced = cardsOf(scenes.filter((scene) => !isPlaced(scene)));
  const offset: CSSProperties & Record<"--top" | "--above", string> = {
    "--top": `${isWide ? 0 : (topHeight ?? 0)}px`,
    "--above": `${above}px`,
  };
  return (
    <SceneActions
      story={story}
      change={change}
      undo={undo}
      // All of it is on the cards themselves.
      selecting={
        isList ? selecting : { selected: [], select: onCurrent, open: onOpen, areaProps: {} }
      }
      hasMenu={isList}
      onJotter={props.onSceneJotter}
      className={styles.view}
    >
      <div className={styles.tools}>
        <button type="button" onClick={() => add({ endOf: null })}>
          + New Card
        </button>
        {!isWide && (
          <button
            type="button"
            aria-pressed={onlyUnplaced}
            onClick={() => setWantsUnplaced(!wantsUnplaced)}
          >
            Show only unplaced
          </button>
        )}
      </div>
      {isList && !scenes.some(isListed) && <p>No scenes to show.</p>}
      <SceneMoves story={story} selected={isList ? selecting.selected : []}>
        <div ref={setArea} data-wide={isWide} className={styles.area} style={offset}>
          {!onlyUnplaced && (
            <div className={styles.chapters}>
              {chapters.map((chapter) => {
                const own = cardsOf(scenes.filter((scene) => scene.chapter === chapter.id));
                const isFolded = folded.includes(chapter.id);
                return (
                  <Group
                    key={chapter.id}
                    chapter={chapter.id}
                    name={chapterTitle(chapter, story)}
                    paint={ownPaint(chapter.color)}
                    hint={inspectorHint(chapterTitle(chapter, story), story)}
                    onOpenChapter={() => props.onOpenChapter(chapter.id)}
                    menu={
                      <>
                        <IdeaBulb
                          link={{ kind: "chapter", id: chapter.id }}
                          name={chapterTitle(chapter, story)}
                        />
                        <ChapterMenuButton
                          id={chapter.id}
                          title={chapterTitle(chapter, story)}
                          onChapterMenu={props.onChapterMenu}
                        />
                      </>
                    }
                    heading={
                      <button
                        type="button"
                        aria-expanded={!isFolded}
                        onClick={() => onFold([chapter.id], !isFolded)}
                      >
                        <span aria-hidden="true">{isFolded ? "▸" : "▾"}</span>{" "}
                        {chapterTitle(chapter, story)} ({own.length})
                      </button>
                    }
                    empty="No placed scenes yet. Drop a scene here."
                    cards={own}
                    isFolded={isFolded}
                    isList={isList}
                    onAdd={add}
                  />
                );
              })}
            </div>
          )}
          <div className={styles.unplaced}>
            <Group
              chapter={null}
              name="Unplaced"
              heading={`Unplaced (${unplaced.length})`}
              empty="No unplaced scenes."
              cards={unplaced}
              isList={isList}
              onAdd={add}
            />
          </div>
        </div>
      </SceneMoves>
      <ScenePlaces story={story} faded={props.filter.faded} />
      <Said>{said}</Said>
    </SceneActions>
  );
}

interface GroupProps {
  readonly chapter: string | null;
  readonly name: string;
  readonly paint?: Paint;
  readonly heading: ReactNode;
  /** What the pointer shows over the heading. */
  readonly hint?: string;
  /** For a double click on the heading. The menu has the same. */
  readonly onOpenChapter?: () => void;
  /** What opens the menu. */
  readonly menu?: ReactNode;
  readonly cards: readonly ReactNode[];
  /** What it says without any. */
  readonly empty: string;
  readonly isFolded?: boolean;
  readonly isList: boolean;
  readonly onAdd: (spot: SceneSpot) => void;
}

/** The scenes of a chapter, or the unplaced ones. */
function Group(props: GroupProps) {
  const { chapter, name, paint, heading, cards, empty, isFolded = false, isList, onAdd } = props;
  const id = useId();
  const { className, ...drop } = useDropEnd(chapter);
  return (
    <section
      {...drop}
      aria-labelledby={id}
      data-group={chapter ?? ""}
      className={`${styles.group} ${className}`}
    >
      <header {...paint}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the menu has the same */}
        <h2
          id={id}
          data-chapter-menu={chapter ?? undefined}
          title={props.hint}
          onDoubleClick={props.onOpenChapter}
        >
          {heading}
        </h2>
        {props.menu}
      </header>
      {!isFolded && (
        <div className={styles.cards}>
          {cards.length === 0 ? (
            <p>{empty}</p>
          ) : isList ? (
            <div role="listbox" aria-labelledby={id} aria-multiselectable="true">
              {cards}
            </div>
          ) : (
            cards
          )}
          <AddHere
            name={`Add a scene at the end of ${name}`}
            onAdd={() => onAdd({ endOf: chapter })}
          />
        </div>
      )}
    </section>
  );
}
