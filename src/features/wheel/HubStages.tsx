// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useState, type KeyboardEvent } from "react";
import type { Guide } from "../../guides/guide.ts";
import type { Measure } from "../../ui/measure.ts";
import { point, wedgePath } from "./geometry.ts";
import { centerLabel, LINE } from "./labels.ts";
import type { Stages } from "./useStages.ts";
import styles from "./Wheel.module.css";

/** Up to eight stages have a pill each. More of them share a ring, in which each has its part. */
const PILL = { height: 26, largest: 14 };
/** With few of them there is room for wider pills, nearer to the middle so that they stay in the hub. */
const FEW = { most: 5, radius: 92, width: 104 };
const MANY = { radius: 105, width: 74 };
const PART = { radius: 114, largest: 11, lines: 3, band: { inner: 72, outer: 153 } };
const MOST_PILLS = 8;
/** A finger can miss the words by this much. */
const REACH = { inner: 45, outer: 150 };

interface HubStagesProps {
  readonly guide: Guide;
  readonly stages: Stages;
  readonly measure: Measure;
  /** How far the wheel is turned, in degrees. The words stay level. */
  readonly turn: number;
}

/** The stages of a guide in the hub. Each shows its hint, and opens its note. */
export function HubStages({ guide, stages, measure, turn }: HubStagesProps) {
  const id = useId();
  const [last, setLast] = useState(0);
  const hasPills = guide.stages.length <= MOST_PILLS;
  const { radius, width } = guide.stages.length <= FEW.most ? FEW : MANY;
  const share = 360 / guide.stages.length;
  const middleOf = (i: number) => (i + 0.5) * share + turn;
  const labelOf = (name: string, i: number, largest: number) => {
    // Beside each other at the top and the bottom, the parts are narrow.
    const isNarrow = Math.abs(Math.cos((middleOf(i) * Math.PI) / 180)) > 0.9;
    const room = hasPills ? width - 12 : isNarrow ? 54 : 58;
    return centerLabel(name, { largest, room, most: hasPills ? 1 : PART.lines }, measure);
  };
  // In a ring the letters all have the same size, that of the longest word.
  const size = hasPills
    ? PILL.largest
    : Math.min(...guide.stages.map(({ name }, i) => labelOf(name, i, PART.largest).size));
  // Another guide can have fewer.
  const entry = Math.min(last, guide.stages.length - 1);

  function onKeyDown(event: KeyboardEvent<SVGGElement>, at: number) {
    const { key, currentTarget, metaKey, ctrlKey, altKey } = event;
    if (metaKey || ctrlKey || altKey) return;
    if (key === "Enter" || key === " ") {
      // Otherwise the page scrolls.
      event.preventDefault();
      stages.show(at);
      return;
    }
    const { length } = guide.stages;
    const to = {
      ArrowRight: (at + 1) % length,
      ArrowDown: (at + 1) % length,
      ArrowLeft: (at + length - 1) % length,
      ArrowUp: (at + length - 1) % length,
      Home: 0,
      End: length - 1,
    }[key];
    if (to === undefined) return;
    event.preventDefault();
    const next = currentTarget.parentElement?.children.item(to);
    if (next instanceof SVGElement) next.focus();
  }

  return (
    <g role="toolbar" aria-label={`Stages of ${guide.name}`}>
      {guide.stages.map(({ name, hint }, i) => {
        // In the middle of its section, of which the first begins at the top.
        const middle = middleOf(i);
        const label = labelOf(name, i, size);
        const { lines } = label;
        const part = { start: middle - share / 2, width: share };
        return (
          <g
            key={name}
            role="button"
            aria-label={name}
            aria-haspopup="dialog"
            aria-describedby={`${id}-${i}`}
            tabIndex={i === entry ? 0 : -1}
            data-stage={i}
            className={styles.stage}
            onClick={() => stages.show(i)}
            onKeyDown={(event) => onKeyDown(event, i)}
            onFocus={({ currentTarget }) => {
              setLast(i);
              if (currentTarget.matches(":focus-visible")) stages.hint({ stage: i, by: "keys" });
            }}
            onBlur={stages.blur}
            onPointerEnter={({ pointerType, buttons }) => {
              if (pointerType !== "touch" && buttons === 0)
                stages.hint({ stage: i, by: "pointer" });
            }}
            onPointerLeave={stages.leave}
          >
            <desc id={`${id}-${i}`}>{hint}</desc>
            {hasPills ? (
              <path d={wedgePath(REACH, part)} className={styles.reachable} />
            ) : (
              <path data-shape d={wedgePath(PART.band, part)} />
            )}
            <g transform={`translate(${point(hasPills ? radius : PART.radius, middle)})`}>
              {hasPills && (
                <rect
                  data-shape
                  x={-width / 2}
                  y={-PILL.height / 2}
                  width={width}
                  height={PILL.height}
                  rx={PILL.height / 2}
                />
              )}
              {lines.map((line, at) => (
                <text
                  // oxlint-disable-next-line react/no-array-index-key -- two lines can be the same
                  key={at}
                  y={(at - (lines.length - 1) / 2) * label.size * LINE}
                  fontSize={label.size}
                >
                  {/* With a space, or the lines would be read as one word. */}
                  {`${line} `}
                </text>
              ))}
            </g>
          </g>
        );
      })}
    </g>
  );
}
