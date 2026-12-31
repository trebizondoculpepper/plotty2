import { GRIP } from "../../ui/dragging.ts";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { middle, middleOf, point, RING, TRACK, type Arc, type Band } from "./geometry.ts";
import styles from "./Wheel.module.css";

interface WheelGripProps {
  readonly scene: string;
  readonly isShown: boolean;
  readonly arc: Arc;
  readonly isPlaced: boolean;
  /** What a scene on the track has of it. */
  readonly trackBand?: Band | undefined;
  /** How many units of the drawing it needs for each pixel. */
  readonly unit: number;
  readonly gripRef: (element: Element | null) => void;
}

/** Half as wide as it is for a mouse, in pixels. */
const HALF = 12;
/** The six dots. */
const DOTS = [-3, 3].flatMap((x) => [-5, 0, 5].map((y) => [x, y] as const));

/**
 * What a scene on the wheel is dragged by. It shows while the pointer is on the scene, or the scene
 * is selected, since a finger can't point. Screen readers don't get it, since the keys do the same.
 */
export function WheelGrip(props: WheelGripProps) {
  const { scene, isShown, arc, isPlaced, trackBand = TRACK, unit, gripRef } = props;
  const reach = HALF * unit + 2;
  const place = isPlaced ? onRing(arc, reach) : onTrack(arc, trackBand, reach);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the scene takes the keys
    <g
      {...GRIP}
      data-scene={isShown ? scene : undefined}
      data-shown={isShown}
      onMouseDown={(event) => {
        // It isn't inside its scene on the page, so the browser would take the focus away.
        event.preventDefault();
        sceneOnPage(scene)?.focus();
      }}
      ref={gripRef}
      aria-hidden="true"
      data-part="grip"
      transform={`translate(${place}) scale(${unit})`}
      className={styles.grip}
    >
      <circle r={HALF} className={styles.gripReach} />
      <circle r={HALF} />
      {DOTS.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={1.5} className={styles.dot} />
      ))}
    </g>
  );
}

/** At the outer end of a wedge. */
function onRing(arc: Arc, reach: number): string {
  return point(RING.outer - reach, middle(arc));
}

/** At the first end of the scene. */
function onTrack(arc: Arc, band: Band, reach: number): string {
  const radius = middleOf(band);
  const aside = (reach / radius) * (180 / Math.PI);
  return point(radius, arc.start + Math.min(aside, arc.width / 2));
}
