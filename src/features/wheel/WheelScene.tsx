import { useDraggable } from "@dnd-kit/react";
import { useContext, type ReactNode, type SVGProps } from "react";
import { GRIP } from "../../ui/dragging.ts";
import { DragContext } from "../../ui/useMovableScene.ts";
import { bandPath, point, RING, TRACK } from "./geometry.ts";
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
}

/** Shows where scenes that are being dragged would land. */
export function Landing({ ring, track }: LandingProps) {
  const { spot } = useContext(DragContext);
  if (spot === null) return null;
  if ("endOf" in spot) {
    return (
      <path
        data-landing="end"
        d={bandPath(spot.endOf === null ? TRACK : RING)}
        className={styles.landing}
      />
    );
  }
  const beside = "before" in spot ? spot.before : spot.after;
  const onRing = ring.find(({ scene }) => scene === beside);
  const arc = (onRing ?? track.find(({ scene }) => scene === beside))?.arc;
  if (!arc) return null;
  const { inner, outer } = onRing ? RING : TRACK;
  const angle = "before" in spot ? arc.start : arc.start + arc.width;
  return (
    <path
      data-landing={"before" in spot ? "before" : "after"}
      d={`M ${point(inner - 6, angle)} L ${point(outer + 6, angle)}`}
      className={styles.landing}
    />
  );
}
