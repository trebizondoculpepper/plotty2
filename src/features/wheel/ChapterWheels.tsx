import { takeOver, useReset } from "./useReset.ts";
// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { placedIn } from "../../model/placement.ts";
import { useDraggable } from "@dnd-kit/react";
import { useContext, useEffect, useRef, useState, type HTMLAttributes } from "react";
import { isChapterShown, shownScenes } from "../../model/chapters.ts";
import { quarters, type Quarter } from "../../model/quarters.ts";
import { storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import type { Chapter } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { chapterWedges } from "../../model/wheelPlaces.ts";
import { ChapterMenuButton } from "../../ui/ChapterMenuButton.tsx";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import type { Measure } from "../../ui/measure.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { ownPaint, scenePaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { DragContext } from "../../ui/useMovableScene.ts";
import { useSelection, type Selecting } from "../../ui/useSelection.ts";
import { count, inspectorHint } from "../../ui/words.ts";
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
  onCircle,
} from "./geometry.ts";
import { AddOnWheel } from "./AddOnWheel.tsx";
import { placesIn } from "./addPlaces.ts";
import { ringLabel } from "./labels.ts";
import { Rim } from "./Rim.tsx";
import { RingLabel } from "./RingLabel.tsx";
import { ScenePreviews, type Edge } from "./ScenePreviews.tsx";
import { usePreviews, type Previews } from "./usePreviews.ts";
import { stampsOf, withStamps } from "../../model/stamps.ts";
import { bulbOnRing, onRing, roomFor } from "./stampPlaces.ts";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { IdeaLightsContext, withIdeas } from "../../ui/ideaLights.ts";
import { WheelBulb } from "./WheelBulb.tsx";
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

/** A smaller wheel for each chapter. The unplaced scenes wait above them. */
export function ChapterWheels(props: ChapterWheelsProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, size, isInLine } = props;
  const { onJotter } = props;
  const { faded } = props.filter;
  const chapters = story.chapters.filter(({ id }) => isChapterShown(chosenChapters, id));
  const scenes = storyOrder(story).filter(shownScenes(story, chosenChapters));
  const unplaced = scenes.filter((scene) => !placedIn(story)(scene));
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
      onJotter={props.onSceneJotter}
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
                    {sceneTitle(scene)} <Stamps story={story} scene={scene} />{" "}
                    <IdeaBulb
                      link={{ kind: "scene", id: scene.id }}
                      name={sceneTitle(scene)}
                      isInOption
                    />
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
                onOpenChapter={props.onOpenChapter}
                onChapterMenu={props.onChapterMenu}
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

function Unplaced({ scene, isSelected, children, ...props }: UnplacedProps) {
  const { ref, handleRef } = useDraggable({ id: scene });
  const { moving } = useContext(DragContext);
  return (
    <div
      {...props}
      ref={ref}
      role="option"
      aria-selected={isSelected}
      data-moving={moving.includes(scene)}
      className={styles.scene}
    >
      <SceneGrip gripRef={handleRef} />
      {children}
    </div>
  );
}

interface ChapterWheelProps extends Pick<ViewProps, "story" | "current" | "onJotter"> {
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
  readonly onOpenChapter: (chapter: string) => void;
  readonly onChapterMenu: ViewProps["onChapterMenu"];
  /** Says where scenes land that are dropped on this wheel. */
  readonly onSpots: (spotAt: SpotAt) => () => void;
}

function ChapterWheel(props: ChapterWheelProps) {
  const { story, current, chapter, size, selecting, colors, faded, measure, onSpots } = props;
  const { previews } = props;
  const reset = useReset(chapter);
  const turn = reset.display?.story ?? props.turn;
  function onTurn(to: number) {
    reset.cancel();
    props.onTurn(to);
  }
  const { selected, sceneProps } = selecting;
  const title = chapterTitle(chapter, story);
  const scenes = new Map(story.scenes.map((scene) => [scene.id, scene]));
  const wedges = chapterWedges(story, chapter.id, size);
  const topId = wedges.find((arc) => into(arc, -props.turn) < arc.width)?.scene;
  const top = scenes.get(topId ?? "");
  const degrees = Math.round(props.turn) % 360;
  const { counts } = useContext(IdeaLightsContext);
  const hasNotes = counts.has(chapter.id);
  const ring = wedges.map(({ scene, ...arc }) => {
    const place = turned(drawn(arc), turn);
    const own = scenes.get(scene);
    const title = sceneTitle(own ?? { title: "" });
    const stamps = own ? stampsOf(story, own) : [];
    const links = counts.get(scene) ?? 0;
    const bulb = links > 0 ? bulbOnRing(CHAPTER_RING, place) : null;
    return {
      scene,
      title,
      whole: own ? withSize(title, own, size) : title,
      color: scenes.get(scene)?.color ?? null,
      stamps,
      links,
      bulb,
      label: ringLabel(title, place, measure, roomFor(CHAPTER_RING, bulb)),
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
        {/* The menu beside it has the same. */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <h2
          {...ownPaint(chapter.color)}
          data-chapter-menu={chapter.id}
          title={inspectorHint(title, story)}
          onDoubleClick={() => props.onOpenChapter(chapter.id)}
        >
          {title}
        </h2>
        <IdeaBulb link={{ kind: "chapter", id: chapter.id }} name={title} />
        <ChapterMenuButton id={chapter.id} title={title} onChapterMenu={props.onChapterMenu} />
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
            onKeyDown={reset.display ? takeOver(turn, onTurn) : undefined}
            aria-valuetext={`${degrees}°${top ? `, ${sceneTitle(top)} at the top` : ""}`}
            onChange={({ target }) => onTurn(target.valueAsNumber)}
          />
        </label>
        <button
          type="button"
          aria-label={`Reset ${title}`}
          disabled={props.turn === 0}
          onClick={() => {
            reset.start({ story: turn, unplaced: 0 }, false);
            props.onTurn(0);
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
          onPointerDownCapture={reset.display ? () => onTurn(turn) : undefined}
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
          <Rim
            turns="the wheel"
            band={CHAPTER_RIM}
            reach={{ inner: CHAPTER_RIM.inner, outer: HALF * 1.12 }}
            turn={turn}
            onHold={() => ({
              turnBy: (by) => onTurn(onCircle(turn + by)),
              cancel: () => onTurn(turn),
            })}
          />
          {ring.length === 0 && <text fontSize={16}>No scenes yet</text>}
          {ring.length > 0 && (
            <g role="listbox" aria-label={`Scenes of ${title}`} aria-multiselectable="true">
              {ring.map(({ scene, whole, color, stamps, links, bulb, label, arc, path }) => (
                <g
                  key={scene}
                  {...sceneProps(scene)}
                  role="option"
                  aria-label={withIdeas(withStamps(whole, stamps), links)}
                  aria-selected={selected.includes(scene)}
                  aria-current={scene === current}
                  aria-describedby={previews.describedBy(scene)}
                  {...scenePaint(color, colors.get(scene))}
                  data-dimmed={faded.has(scene)}
                  className={wheel.scene}
                >
                  <path d={path} />
                  <RingLabel label={label} angle={middle(arc)} ring={CHAPTER_RING} />
                  <WheelStamps scene={scene} row={onRing(stamps, CHAPTER_RING, arc, label, null)} />
                  <WheelBulb link={{ kind: "scene", id: scene }} place={bulb} />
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
  if ("at" in spot) return null;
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
