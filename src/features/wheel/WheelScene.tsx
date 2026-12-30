import { useDraggable } from "@dnd-kit/react";
import { useContext, type ReactNode, type SVGProps } from "react";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { GRIP } from "../../ui/dragging.ts";
import { DragContext } from "../../ui/useMovableScene.ts";
import { bandPath, CHAPTERS, into, point, RING, TRACK, wedgePath, type Arc } from "./geometry.ts";
import type { DrawnChapter } from "./ChapterBand.tsx";
import type { Drawn } from "./drop.ts";
import styles from "./Wheel.module.css";

interface WheelSceneProps extends SVGProps<SVGGElement> {
  readonly scene: string;
  readonly isSelected: boolean;
  readonly children: ReactNode;
}

/**
 * A scene of the wheel, which can be dragged. A finger drags only one that is selected, since on
 * the others it scrolls the page.
 */
export function WheelScene({ scene, isSelected, children, ...props }: WheelSceneProps) {
  const { ref } = useDraggable({ id: scene });
  const { moving } = useContext(DragContext);
  return (
    <g
      {...props}
      {...(isSelected && GRIP)}
      ref={ref}
      data-moving={moving.includes(scene)}
      className={styles.scene}
    >
      {children}
    </g>
  );
}

interface LandingProps {
  readonly ring: readonly Drawn[];
  readonly track: readonly Drawn[];
  readonly chapters: readonly DrawnChapter[];
  /** How far the wheel is turned. */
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
  turn,
}: LandingProps & { readonly spot: SceneSpot }) {
  if ("at" in spot) {
    return <path data-landing="at" d={acrossTrack(spot.at + turn)} className={styles.landing} />;
  }
  if ("endOf" in spot) {
    const empty = chapters.find(({ chapter }) => chapter === spot.endOf);
    return (
      <>
        <path
          data-landing="end"
          d={empty ? wedgePath(RING, empty.arc) : bandPath(TRACK)}
          className={styles.landing}
        />
        {empty && <LandingChapter {...empty} />}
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
      {chapter && <LandingChapter {...chapter} />}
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

/** Shows where a chapter that is being dragged would come: across the ring and the bands. */
export function ChapterLanding({ chapters }: Pick<LandingProps, "chapters">) {
  const { chapterSpot: spot } = useContext(DragContext);
  if (!spot) return null;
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
