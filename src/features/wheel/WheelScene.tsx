import { useDraggable } from "@dnd-kit/react";
import { useContext, useState, type PointerEvent, type ReactNode, type SVGProps } from "react";
import { createPortal, flushSync } from "react-dom";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { DragContext } from "../../ui/useMovableScene.ts";
import {
  bandPath,
  CHAPTERS,
  into,
  point,
  RING,
  TRACK,
  wedgePath,
  type Arc,
  type Band,
} from "./geometry.ts";
import type { DrawnChapter } from "./ChapterBand.tsx";
import type { Drawn } from "./drop.ts";
import { WheelGrip } from "./WheelGrip.tsx";
import styles from "./Wheel.module.css";

interface WheelSceneProps extends SVGProps<SVGGElement> {
  readonly scene: string;
  readonly arc: Arc;
  readonly isPlaced: boolean;
  /** What a scene on the track has of it. */
  readonly trackBand?: Band;
  /** How many units of the drawing its grip needs for each pixel. */
  readonly unit: number;
  /** Where the grips are drawn. */
  readonly gripLayer: SVGGElement | null;
  readonly children: ReactNode;
}

/**
 * A scene of the wheel, which is dragged by its grip. The grips are drawn over all scenes, since the
 * next wedge would cover half of one on a full wheel. For React each is still inside its scene, so
 * a click on it is one on the scene, and the pointer doesn't leave the scene on its way there.
 */
export function WheelScene(props: WheelSceneProps) {
  const { scene, arc, isPlaced, trackBand, unit, gripLayer, children, ...rest } = props;
  const { ref, handleRef } = useDraggable({ id: scene });
  const { moving } = useContext(DragContext);
  const [isOver, setIsOver] = useState(false);
  const isMoving = moving.includes(scene);

  function onPointer({ pointerType, buttons }: PointerEvent) {
    if (isOver || pointerType === "touch" || buttons !== 0) return;
    // At once. Otherwise a quick click could begin on the scene and end on its grip, and the browser
    // would take it for one on what is behind both.
    flushSync(() => setIsOver(true));
  }

  const grip = (
    <WheelGrip
      scene={scene}
      isShown={isOver || isMoving || rest["aria-selected"] === true}
      arc={arc}
      isPlaced={isPlaced}
      trackBand={trackBand}
      unit={unit}
      gripRef={handleRef}
    />
  );
  return (
    <g
      {...rest}
      ref={ref}
      data-moving={isMoving}
      className={styles.scene}
      onPointerOver={onPointer}
      // A scene can also come to where the pointer is.
      onPointerMove={onPointer}
      onPointerLeave={() => setIsOver(false)}
    >
      {children}
      {gripLayer && createPortal(grip, gripLayer)}
    </g>
  );
}

interface LandingProps {
  readonly ring: readonly Drawn[];
  readonly track: readonly Drawn[];
  readonly chapters: readonly DrawnChapter[];
  /** The unplaced chapters without scenes. */
  readonly waiting: readonly Pick<DrawnChapter, "chapter" | "arc">[];
  /** How far the outer track is turned. */
  readonly turn: number;
}

/**
 * How far from the border of two chapters, so that it can be seen which of them a scene would join.
 * Less in a scene that is narrower than this.
 */
const INSIDE = 0.8;

/** Shows where scenes that are being dragged would land, and in which chapter. */
export function Landing(props: LandingProps) {
  const { spot } = useContext(DragContext);
  return spot && <LandingAt {...props} spot={spot} />;
}

/** Shows where a scene would come, and in which chapter. */
export function LandingAt({
  spot,
  ring,
  track,
  chapters,
  waiting,
  turn,
}: LandingProps & { readonly spot: SceneSpot }) {
  // The only chapter of the book has none.
  const hasBands = chapters.length > 1;
  if ("at" in spot) {
    return <path data-landing="at" d={acrossTrack(spot.at + turn)} className={styles.landing} />;
  }
  if ("endOf" in spot) {
    const isIt = ({ chapter }: { readonly chapter: string }) => chapter === spot.endOf;
    const empty = chapters.find(isIt);
    const outside = waiting.find(isIt);
    const outline = empty
      ? wedgePath(RING, empty.arc)
      : outside
        ? wedgePath(TRACK, outside.arc)
        : bandPath(TRACK);
    return (
      <>
        <path data-landing="end" d={outline} className={styles.landing} />
        {empty && hasBands && <LandingChapter {...empty} />}
      </>
    );
  }
  const beside = "before" in spot ? spot.before : spot.after;
  const onRing = ring.find(({ scene }) => scene === beside);
  const arc = (onRing ?? track.find(({ scene }) => scene === beside))?.arc;
  if (!arc) return null;
  const { inner, outer } = onRing ? RING : TRACK;
  const isBefore = "before" in spot;
  const angle = isBefore ? arc.start : arc.start + arc.width;
  const inside = arc.start + arc.width / 2;
  const chapter = onRing && chapters.find((one) => isIn(one.arc, inside));
  const step = Math.min(INSIDE, arc.width / 2) * (isBefore ? 1 : -1);
  const isAtBorder = chapter && !isIn(chapter.arc, angle - step);
  const at = isAtBorder ? angle + step : angle;
  return (
    <>
      {chapter && hasBands && <LandingChapter {...chapter} />}
      <path
        data-landing={isBefore ? "before" : "after"}
        d={`M ${point(inner - 6, at)} L ${point(outer, at)}`}
        className={styles.landing}
      />
    </>
  );
}

/** A line across the outer track. */
function acrossTrack(angle: number): string {
  return `M ${point(TRACK.inner - 6, angle)} L ${point(TRACK.outer, angle)}`;
}

/**
 * Shows where a chapter that is being dragged would come: across the ring and the bands, or across
 * the outer track.
 */
export function ChapterLanding({ chapters, turn }: Pick<LandingProps, "chapters" | "turn">) {
  const { chapterSpot: spot } = useContext(DragContext);
  if (!spot || "endOf" in spot) return null;
  if ("at" in spot) {
    return (
      <path
        data-landing-chapter="outside"
        d={acrossTrack(spot.at + turn)}
        className={styles.landing}
      />
    );
  }
  const isBefore = "before" in spot;
  const beside = chapters.find(({ chapter }) => chapter === (isBefore ? spot.before : spot.after));
  if (!beside) return null;
  const { start, width } = beside.arc;
  const angle = isBefore ? start : start + width;
  return (
    <path
      data-landing-chapter={isBefore ? "before" : "after"}
      d={`M ${point(RING.inner - 6, angle)} L ${point(CHAPTERS.outer + 4, angle)}`}
      className={styles.landing}
    />
  );
}

function LandingChapter({ chapter, arc }: Pick<DrawnChapter, "chapter" | "arc">) {
  return <path data-landing-in={chapter} d={wedgePath(CHAPTERS, arc)} className={styles.landing} />;
}

function isIn(arc: Arc, angle: number): boolean {
  const past = into(arc, angle);
  return past > 0 && past < arc.width;
}
