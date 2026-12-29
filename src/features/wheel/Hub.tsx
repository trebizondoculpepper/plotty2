// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId } from "react";
import type { Circle, HubWords } from "../../model/hub.ts";
import type { Measure } from "../../ui/measure.ts";
import { textPath } from "./geometry.ts";
import { hubLabel, type Label } from "./labels.ts";
import styles from "./Wheel.module.css";

const STAGE_RADIUS = 105;
const CONTRAST_RADIUS = 168;
const PILL = { width: 74, height: 26 };
/** Along the circle, where one of each together has a quarter: 264 units. */
const ROOM = { axis: 148, diagonal: 108 };

interface HubProps {
  readonly words: HubWords;
  readonly measure: Measure;
  /** How far the wheel is turned, in degrees. The words stay level, or follow the circle. */
  readonly turn: number;
  /** Otherwise the dots and lines of tags take their place, and that of the dotted cross. */
  readonly hasStages: boolean;
}

/** The words in the middle. They don't depend on the scenes. */
export function Hub({ words, measure, turn, hasStages }: HubProps) {
  const { inner, middle, outer, hidden } = words;
  const isShown = (circle: Circle) => !hidden.includes(circle) && (hasStages || circle !== "inner");
  const contrasts = [...(isShown("outer") ? outer : []), ...(isShown("middle") ? middle : [])];
  const said = [
    "The hub.",
    ...(isShown("inner") ? [`Stages: ${inner.join(", ")}.`] : []),
    ...(contrasts.length > 0 ? [`Contrasts: ${contrasts.join(", ")}.`] : []),
  ];
  // Two places can have the same word.
  /* oxlint-disable react/no-array-index-key */
  return (
    <g role="img" aria-label={said.join(" ")} className={styles.hub}>
      {hasStages && isShown("outer") && (
        <path
          d="M 0 -152 V 152 M -152 0 H 152"
          transform={`rotate(${turn})`}
          className={styles.axes}
        />
      )}
      {isShown("inner") &&
        inner.map((word, i) => {
          // In the middle of its section, of which the first begins at the top.
          const angle = ((i + 0.5) / 4 + turn / 180) * Math.PI;
          const x = STAGE_RADIUS * Math.sin(angle);
          const y = -STAGE_RADIUS * Math.cos(angle);
          const { size, lines } = hubLabel(word, 14, PILL.width - 12, measure);
          return (
            <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
              <rect
                x={-PILL.width / 2}
                y={-PILL.height / 2}
                {...PILL}
                rx={PILL.height / 2}
                className={styles.pill}
              />
              <text fontSize={size}>{lines}</text>
            </g>
          );
        })}
      {isShown("outer") &&
        outer.map((word, i) => (
          <Around
            key={i}
            // Capitals have a space of 1 between them, and are bold.
            label={hubLabel(word.toUpperCase(), 13, ROOM.axis, (text) => measure(text) * 1.17)}
            angle={i * 90 + turn}
            className={styles.axis}
          />
        ))}
      {isShown("middle") &&
        middle.map((word, i) => (
          <Around
            key={i}
            label={hubLabel(word, 13, ROOM.diagonal, measure)}
            angle={i * 90 + 45 + turn}
          />
        ))}
    </g>
  );
  /* oxlint-enable react/no-array-index-key */
}

interface AroundProps {
  readonly label: Label;
  readonly angle: number;
  readonly className?: string;
}

/** A word that follows the circle. */
function Around({ label, angle, className }: AroundProps) {
  const id = useId();
  return (
    <>
      <path id={id} d={textPath(CONTRAST_RADIUS, { start: angle - 45, width: 90 })} fill="none" />
      <text fontSize={label.size} className={className}>
        <textPath href={`#${id}`} startOffset="50%">
          {label.lines}
        </textPath>
      </text>
    </>
  );
}
