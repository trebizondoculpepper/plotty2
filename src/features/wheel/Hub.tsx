// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { textPath } from "./geometry.ts";
import styles from "./Wheel.module.css";
import { useId } from "react";

/** The words of the Story Circle, clockwise from the top. */
const STAGES = ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"];
const AXES = ["Order", "Ignorance", "Chaos", "Enlightenment"];
const DIAGONALS = ["Familiar", "Unfamiliar", "Death", "Life"];

const STAGE_RADIUS = 105;
const CONTRAST_RADIUS = 168;
const PILL = { width: 74, height: 26 };

/** The words in the middle. They don't depend on the scenes. */
export function Hub() {
  return (
    <g
      role="img"
      aria-label={`The hub. Stages: ${STAGES.join(", ")}. Contrasts: ${[...AXES, ...DIAGONALS].join(", ")}.`}
      className={styles.hub}
    >
      <path d="M 0 -152 V 152 M -152 0 H 152" className={styles.axes} />
      {STAGES.map((word, i) => {
        // In the middle of its section, of which the first begins at the top.
        const angle = ((i + 0.5) * Math.PI) / 4;
        const x = STAGE_RADIUS * Math.sin(angle);
        const y = -STAGE_RADIUS * Math.cos(angle);
        return (
          <g key={word} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
            <rect
              x={-PILL.width / 2}
              y={-PILL.height / 2}
              {...PILL}
              rx={PILL.height / 2}
              className={styles.pill}
            />
            <text className={styles.stage}>{word}</text>
          </g>
        );
      })}
      {AXES.map((word, i) => (
        <Around key={word} word={word.toUpperCase()} angle={i * 90} className={styles.axis} />
      ))}
      {DIAGONALS.map((word, i) => (
        <Around key={word} word={word} angle={i * 90 + 45} className={styles.diagonal} />
      ))}
    </g>
  );
}

interface AroundProps {
  readonly word: string;
  readonly angle: number;
  readonly className: string;
}

/** A word that follows the circle. */
function Around({ word, angle, className }: AroundProps) {
  const id = useId();
  return (
    <>
      <path id={id} d={textPath(CONTRAST_RADIUS, { start: angle - 45, width: 90 })} fill="none" />
      <text className={className}>
        <textPath href={`#${id}`} startOffset="50%">
          {word}
        </textPath>
      </text>
    </>
  );
}
