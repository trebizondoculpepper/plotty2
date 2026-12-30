import { useId } from "react";
import { isBelow, middle, textPath, type Arc, type Band } from "./geometry.ts";
import { LINE, type Label } from "./labels.ts";
import styles from "./Wheel.module.css";

interface CurvedLabelProps {
  readonly label: Label;
  readonly arc: Arc;
  /** The words stand in the middle of it. */
  readonly band: Band;
  readonly className?: string;
}

/** Words that follow the circle, and are never upside down. */
export function CurvedLabel({ label, arc, band, className = "" }: CurvedLabelProps) {
  const id = useId();
  const { size, lines } = label;
  // Below the hub the words are the other way up, so that the first line is nearer to it.
  const outwards = isBelow(middle(arc)) ? -1 : 1;
  return lines.map((line, i) => {
    const above = ((lines.length - 1) / 2 - i) * size * LINE;
    const radius = (band.inner + band.outer) / 2 + outwards * (above - size * 0.35);
    return (
      // oxlint-disable-next-line react/no-array-index-key
      <text key={i} fontSize={size} className={`${styles.around} ${className}`}>
        <path id={`${id}${i}`} d={textPath(radius, arc)} fill="none" />
        <textPath href={`#${id}${i}`} startOffset="50%">
          {line}
        </textPath>
      </text>
    );
  });
}
