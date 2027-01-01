import { GRIP } from "../../ui/dragging.ts";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { middle, middleOf, point, RING, TRACK, type Arc, type Band } from "./geometry.ts";
import { GRIP_HALF, gripInset } from "./grip.ts";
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

/** The six dots. */
const DOTS = [-3, 3].flatMap((x) => [-5, 0, 5].map((y) => [x, y] as const));

/**
 * What a scene on the wheel is dragged by. It shows while the pointer is on the scene, or the scene
 * is selected, since a finger can't point. Screen readers don't get it, since the keys do the same.
 */
export function WheelGrip(props: WheelGripProps) {
  const { scene, isShown, arc, isPlaced, trackBand = TRACK, unit, gripRef } = props;
  const place = isPlaced
    ? point(RING.outer - gripInset(unit), middle(arc))
    : onTrack(arc, trackBand, gripInset(unit));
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
      <circle r={GRIP_HALF} className={styles.gripReach} />
      <circle r={GRIP_HALF} />
      {DOTS.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={1.5} className={styles.dot} />
      ))}
    </g>
  );
}

/** At the first end of the scene. */
function onTrack(arc: Arc, band: Band, reach: number): string {
  const radius = middleOf(band);
  const aside = (reach / radius) * (180 / Math.PI);
  return point(radius, arc.start + Math.min(aside, arc.width / 2));
}
