// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useDraggable } from "@dnd-kit/react";
import { useContext, useEffect, useRef, useState, type HTMLAttributes } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { quarters, type Quarter } from "../../model/quarters.ts";
import { storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { editChapter, type Chapter } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { chapterWedges } from "../../model/wheelPlaces.ts";
import { attempt } from "../../state/attempt.ts";
import { ChapterField } from "../../ui/ChapterField.tsx";
import { GRIP } from "../../ui/dragging.ts";
import type { Measure } from "../../ui/measure.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { ownPaint, scenePaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { DragContext } from "../../ui/useMovableScene.ts";
import { useSelection, type Selecting } from "../../ui/useSelection.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { withSize } from "./sizeWords.ts";
import { spotInChapter, type Drawn } from "./drop.ts";
import {
  bandPath,
  CHAPTER_RIM,
  CHAPTER_RING,
  drawn,
  into,
  middle,
  middleOf,
  point,
  turned,
  wedgePath,
} from "./geometry.ts";
import { AddOnWheel } from "./AddOnWheel.tsx";
import { placesIn } from "./addPlaces.ts";
import { ringLabel } from "./labels.ts";
import { Rim } from "./Rim.tsx";
import { RingLabel } from "./RingLabel.tsx";
import { ScenePreviews, type Edge } from "./ScenePreviews.tsx";
import { usePreviews, type Previews } from "./usePreviews.ts";
import { withStamps } from "../../model/stamps.ts";
import { onRing, roomFor } from "./stampPlaces.ts";
import { WheelStamps } from "./WheelStamps.tsx";
import styles from "./ChapterWheels.module.css";
import wheel from "./Wheel.module.css";

const HALF = CHAPTER_RIM.outer + 4;

interface ChapterWheelsProps extends ViewProps {
  /** What the width of a placed scene stands for. */
  readonly size: SceneSize;
  /** All wheels in one line that scrolls sideways. */
  readonly isInLine: boolean;
}

/** A smaller wheel for each chapter. Unplaced scenes are in no chapter, and wait above them. */
export function ChapterWheels(props: ChapterWheelsProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, size, isInLine } = props;
  const { onJotter } = props;
  const { faded } = props.filter;
  const chapters = story.chapters.filter(({ id }) => isChapterShown(chosenChapters, id));
  const scenes = storyOrder(story).filter(({ chapter }) => isChapterShown(chosenChapters, chapter));
  const unplaced = scenes.filter(({ chapter }) => chapter === null);
  const selecting = useSelection({
    // The wheels one after the other, and then the unplaced scenes.
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });
  const { selected } = selecting;
  const previews = usePreviews(story, selected);
  const [turns, setTurns] = useState<Readonly<Record<string, number>>>({});
  const measure = useMeasure();
  const colors = quarters(story);
  function edgeOf(id: string): Edge | null {
    const chapter = scenes.find((scene) => scene.id === id)?.chapter ?? null;
    if (chapter === null) return null;
    const arc = chapterWedges(story, chapter, size).find(({ scene }) => scene === id);
    if (!arc) return null;
    const angle = middle(turned(drawn(arc), turns[chapter] ?? 0));
    return { angle, radius: CHAPTER_RING.outer / HALF };
  }
  const spots = useRef(new Map<string, SpotAt>());
  return (
    <SceneActions
      story={story}
      change={change}
      undo={undo}
      selecting={selecting}
      canSplit
      onColor={props.onSceneColor}
      moreItems={({ id }) => [previews.menuItem(id)]}
      className={styles.chapters}
    >
      <SceneMoves
        story={story}
        // A scene that has a place already stays there.
        selected={selected.filter((id) => unplaced.some((scene) => scene.id === id))}
        spotAt={(x, y) => {
          const under = document.elementFromPoint(x, y)?.closest<SVGElement>("[data-wheel]");
          return spots.current.get(under?.dataset.wheel ?? "")?.(x, y) ?? null;
        }}
      >
        <ScenePreviews
          story={story}
          previews={previews}
          faded={faded}
          edgeOf={edgeOf}
          placeOf={({ chapter }) => {
            const own = story.chapters.find(({ id }) => id === chapter);
            return own ? chapterTitle(own, story) : "Unplaced";
          }}
        >
          {unplaced.length > 0 && (
            <section aria-label="Unplaced" className={styles.unplaced}>
              <h2>Unplaced ({unplaced.length})</h2>
              <div role="listbox" aria-label="Unplaced scenes" aria-multiselectable="true">
                {unplaced.map((scene) => (
                  <Unplaced
                    key={scene.id}
                    {...selecting.sceneProps(scene.id)}
                    scene={scene.id}
                    isSelected={selected.includes(scene.id)}
                    {...scenePaint(scene.color, undefined)}
                    aria-current={scene.id === current}
                    aria-describedby={previews.describedBy(scene.id)}
                    data-dimmed={faded.has(scene.id)}
                  >
                    {sceneTitle(scene)} <Stamps scene={scene} />
                  </Unplaced>
                ))}
              </div>
            </section>
          )}
          <div className={styles.wheels} data-line={isInLine}>
            {chapters.map((chapter) => (
              <ChapterWheel
                key={chapter.id}
                story={story}
                change={change}
                current={current}
                chapter={chapter}
                size={size}
                selecting={selecting}
                colors={colors}
                faded={faded}
                measure={measure}
                previews={previews}
                turn={turns[chapter.id] ?? 0}
                onTurn={(turn) => setTurns((now) => ({ ...now, [chapter.id]: turn }))}
                onJotter={onJotter}
                onSpots={(spotAt) => {
                  spots.current.set(chapter.id, spotAt);
                  return () => spots.current.delete(chapter.id);
                }}
              />
            ))}
          </div>
        </ScenePreviews>
      </SceneMoves>
    </SceneActions>
  );
}

type SpotAt = (x: number, y: number) => ReturnType<typeof spotInChapter>;

interface UnplacedProps extends HTMLAttributes<HTMLDivElement> {
  readonly scene: string;
  readonly isSelected: boolean;
}

/** A finger drags only one that is selected, since on the others it scrolls the page. */
function Unplaced({ scene, isSelected, children, ...props }: UnplacedProps) {
  const { ref } = useDraggable({ id: scene });
  const { moving } = useContext(DragContext);
  return (
    <div
      {...props}
      {...(isSelected && GRIP)}
      ref={ref}
      role="option"
      aria-selected={isSelected}
      data-moving={moving.includes(scene)}
      className={styles.scene}
    >
      {children}
    </div>
  );
}

interface ChapterWheelProps extends Pick<ViewProps, "story" | "change" | "current" | "onJotter"> {
  readonly chapter: Chapter;
  readonly size: SceneSize;
  readonly selecting: Selecting;
  readonly colors: ReadonlyMap<string, Quarter>;
  readonly faded: ReadonlySet<string>;
  readonly measure: Measure;
  readonly previews: Previews;
  /** How far it is turned, in degrees. */
  readonly turn: number;
  readonly onTurn: (turn: number) => void;
  /** Says where scenes land that are dropped on this wheel. */
  readonly onSpots: (spotAt: SpotAt) => () => void;
}

function ChapterWheel(props: ChapterWheelProps) {
  const { story, change, current, chapter, size, selecting, colors, faded, measure, onSpots } =
    props;
  const { previews, turn, onTurn } = props;
  const hasNotes = chapter.notes !== "";
  const { selected, sceneProps } = selecting;
  const title = chapterTitle(chapter, story);
  const scenes = new Map(story.scenes.map((scene) => [scene.id, scene]));
  const wedges = chapterWedges(story, chapter.id, size);
  const topId = wedges.find((arc) => into(arc, -turn) < arc.width)?.scene;
  const top = scenes.get(topId ?? "");
  const degrees = Math.round(turn) % 360;
  const ring = wedges.map(({ scene, ...arc }) => {
    const place = turned(drawn(arc), turn);
    const own = scenes.get(scene);
    const title = sceneTitle(own ?? { title: "" });
    return {
      scene,
      title,
      whole: own ? withSize(title, own, size) : title,
      color: scenes.get(scene)?.color ?? null,
      stamps: scenes.get(scene)?.stamps ?? [],
      arc: place,
      path: wedgePath(CHAPTER_RING, place),
    };
  });
  const drawing = useRef<SVGSVGElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  function spotAt(x: number, y: number) {
    const toWindow = drawing.current?.getScreenCTM();
    if (!toWindow) return null;
    const place = new DOMPoint(x, y).matrixTransform(toWindow.inverse());
    return spotInChapter(place.x, place.y, ring, chapter.id);
  }
  useEffect(() => onSpots(spotAt));
  return (
    <section aria-label={title} className={styles.wheel}>
      <header>
        <ChapterName story={story} change={change} chapter={chapter} />
        <button
          type="button"
          aria-label={`Jotter of ${title}${hasNotes ? ", has notes" : ""}`}
          onClick={() => props.onJotter(chapter.id)}
        >
          {hasNotes && <span aria-hidden="true">● </span>}Jotter
        </button>
        <span>{count(ring.length, "scene")}</span>
        <label>
          Rotate
          <input
            ref={slider}
            type="range"
            aria-label={`Rotate ${title}`}
            min={0}
            max={359}
            value={degrees}
            aria-valuetext={`${degrees}°${top ? `, ${sceneTitle(top)} at the top` : ""}`}
            onChange={({ target }) => onTurn(target.valueAsNumber)}
          />
        </label>
        <button
          type="button"
          aria-label={`Reset ${title}`}
          disabled={turn === 0}
          onClick={() => {
            onTurn(0);
            // This button can't keep the focus.
            slider.current?.focus();
          }}
        >
          Reset
        </button>
      </header>
      <div className={wheel.wheel}>
        <svg
          ref={drawing}
          viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
          role="group"
          aria-label={`Wheel of ${title}`}
          data-wheel={chapter.id}
          data-part="wheel"
          fontFamily="inherit"
        >
          <path d={bandPath(CHAPTER_RING)} fillRule="evenodd" className={wheel.ring} />
          {/* All of it takes a drop. */}
          <circle r={HALF} fill="transparent" />
          <Rim band={CHAPTER_RIM} reach={HALF * 1.12} turn={turn} onTurn={onTurn} />
          {ring.length === 0 && <text fontSize={16}>No scenes yet</text>}
          {ring.length > 0 && (
            <g role="listbox" aria-label={`Scenes of ${title}`} aria-multiselectable="true">
              {ring.map(({ scene, title: name, whole, color, stamps, arc, path }) => (
                <g
                  key={scene}
                  {...sceneProps(scene)}
                  role="option"
                  aria-label={withStamps(whole, stamps)}
                  aria-selected={selected.includes(scene)}
                  aria-current={scene === current}
                  aria-describedby={previews.describedBy(scene)}
                  {...scenePaint(color, colors.get(scene))}
                  data-dimmed={faded.has(scene)}
                  className={wheel.scene}
                >
                  <path d={path} />
                  <RingLabel
                    label={ringLabel(name, arc, measure, roomFor(stamps, CHAPTER_RING))}
                    angle={middle(arc)}
                    ring={CHAPTER_RING}
                  />
                  <WheelStamps scene={scene} stamps={stamps} placeOf={onRing(CHAPTER_RING, arc)} />
                </g>
              ))}
            </g>
          )}
          {/* Over everything, since a wedge covers half of the edge of the one before it. */}
          {ring.map(
            ({ scene, path }) =>
              selected.includes(scene) && <path key={scene} d={path} className={wheel.selected} />,
          )}
          <AddOnWheel
            label={`Add a scene to ${title}`}
            drawing={drawing}
            size={2 * HALF}
            places={placesIn({
              chapter: chapter.id,
              title,
              arc: { start: 0, width: 360 },
              scenes: ring,
            })}
            radiusOf={({ isFree }) => (isFree ? middleOf(CHAPTER_RING) : CHAPTER_RING.inner)}
            spotAt={spotAt}
            current={current}
            landing={(spot) => <LandingAt spot={spot} chapter={chapter.id} ring={ring} />}
          />
          <Landing chapter={chapter.id} ring={ring} />
        </svg>
      </div>
    </section>
  );
}

type ChapterNameProps = Pick<ChapterWheelProps, "story" | "change" | "chapter">;

function ChapterName({ story, change, chapter }: ChapterNameProps) {
  const [isEditing, setIsEditing] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const title = chapterTitle(chapter, story);
  if (isEditing) {
    return (
      <ChapterField
        label={`New title of ${title}`}
        title={chapter.title}
        onDone={(value, how) => {
          setIsEditing(false);
          // The button is back a moment later.
          if (how === "key") requestAnimationFrame(() => renameButton.current?.focus());
          const words = value?.trim() ?? "";
          if (words === "" || words === chapter.title) return;
          attempt(story, change, (now) => editChapter(now, chapter.id, { title: words }));
        }}
      />
    );
  }
  return (
    <>
      {/* The button beside it does the same. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <h2
        {...ownPaint(chapter.color)}
        title="Double-click to rename"
        onDoubleClick={() => setIsEditing(true)}
      >
        {title}
      </h2>
      <button
        ref={renameButton}
        type="button"
        aria-label={`Rename ${title}`}
        onClick={() => setIsEditing(true)}
      >
        ✎
      </button>
    </>
  );
}

interface LandingProps {
  readonly chapter: string;
  readonly ring: readonly Drawn[];
}

/** Shows where a scene that is being dragged would land. */
function Landing(props: LandingProps) {
  const { spot } = useContext(DragContext);
  return spot && <LandingAt {...props} spot={spot} />;
}

function LandingAt({ spot, chapter, ring }: LandingProps & { readonly spot: SceneSpot }) {
  const { inner, outer } = CHAPTER_RING;
  if ("endOf" in spot) {
    if (spot.endOf !== chapter) return null;
    return <path data-landing="end" d={bandPath(CHAPTER_RING)} className={wheel.landing} />;
  }
  const isBefore = "before" in spot;
  const beside = isBefore ? spot.before : spot.after;
  const arc = ring.find(({ scene }) => scene === beside)?.arc;
  if (!arc) return null;
  const angle = isBefore ? arc.start : arc.start + arc.width;
  return (
    <path
      data-landing={isBefore ? "before" : "after"}
      d={`M ${point(inner - 6, angle)} L ${point(outer + 6, angle)}`}
      className={wheel.landing}
    />
  );
}
