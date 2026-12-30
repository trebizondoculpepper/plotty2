// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import type { SVGProps } from "react";
import type { GraphPoint } from "../../model/intensityGraph.ts";
import styles from "./Intensity.module.css";
import { ARROWS } from "./layout.ts";
import { usePull } from "./usePull.ts";

interface PointProps extends Omit<SVGProps<SVGGElement>, "name" | "ref"> {
  readonly name: GraphPoint["name"];
  readonly intensity: number;
  readonly isSelected: boolean;
  /** It has the pointer or the focus. */
  readonly isSeen: boolean;
  readonly onPull: (intensity: number | null) => void;
  readonly onSet: (intensity: number) => void;
}

/** An intensity that the author set, which can be dragged up and down. */
export function Point({
  name,
  intensity,
  isSelected,
  isSeen,
  onPull,
  onSet,
  ...props
}: PointProps) {
  // On the others a finger scrolls the page.
  const pulling = usePull({ intensity, isForFingers: isSelected, onPull, onSet });
  return (
    <g
      {...props}
      {...pulling}
      role="button"
      data-point={name.replace(/ \d+$/, "")}
      data-selected={isSelected}
      className={styles.point}
    >
      <circle r={12} className={styles.reach} />
      <PointShape name={name} />
      {isSelected && <circle r={13} className={styles.selected} />}
      {isSeen && (
        <path
          d={`M-4 ${-ARROWS.from}L0 ${-ARROWS.to}L4 ${-ARROWS.from}zM-4 ${ARROWS.from}L0 ${ARROWS.to}L4 ${ARROWS.from}z`}
          data-part="arrows"
          className={styles.arrows}
        />
      )}
    </g>
  );
}

function PointShape({ name }: Pick<GraphPoint, "name">) {
  if (name === "Introduced") return <circle r={6} className={styles.hollow} />;
  if (name === "Unplaced") return <circle r={6} className={styles.dashed} />;
  if (name !== "Last seen") return <circle r={4} className={styles.filled} />;
  return (
    <>
      <circle r={9} className={styles.hollow} />
      <circle r={6} className={styles.filled} />
    </>
  );
}
