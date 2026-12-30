import type { Guide } from "../../guides/guide.ts";
import type { Measure } from "../../ui/measure.ts";
import { point, wedgePath } from "./geometry.ts";
import { HubLayer } from "./HubLayer.tsx";
import { centerLabel, LINE, partLabels } from "./labels.ts";
import type { Stages } from "./useStages.ts";
import styles from "./Wheel.module.css";

/** Up to eight stages have a pill each. More of them share a ring, in which each has its part. */
const PILL = { height: 26, largest: 14 };
const MOST_PILLS = 8;
/** With so many or fewer there is room for wider pills, nearer to the middle so that they stay in. */
const FEW = 5;
const PARTS = { margin: 1, smallest: 8, lines: 3 };
/** A finger can miss the words by this much. */
const REACH = 45;
/** The room beside the concepts, and without them. */
const BESIDE = {
  outer: 150,
  few: { radius: 92, width: 104 },
  many: { radius: 105, width: 74 },
  parts: { band: { inner: 72, outer: 153 }, radius: 120, reach: 20, largest: 11 },
};
const ALONE = {
  outer: 186,
  few: { radius: 118, width: 124 },
  many: { radius: 134, width: 92 },
  parts: { band: { inner: 72, outer: 186 }, radius: 138, reach: 36, largest: 13 },
};

export interface HubLayerOf {
  readonly guide: Guide;
  readonly stages: Stages;
  readonly measure: Measure;
  /** How far the wheel is turned, in degrees. The words never stand on their heads. */
  readonly turn: number;
}

/** The stages of a guide, around the middle of the hub. Their words stay level. */
export function HubStages({ guide, stages, measure, turn }: HubLayerOf) {
  const count = guide.stages.length;
  const room = guide.perimeter ? BESIDE : ALONE;
  const hasPills = count <= MOST_PILLS;
  const { radius, width } = count <= FEW ? room.few : room.many;
  const share = 360 / count;
  const names = guide.stages.map(({ name }) => name);
  const ring = hasPills ? null : partLabels(names, turn, { ...PARTS, ...room.parts }, measure);
  const labels = ring
    ? ring.labels.map((label) => ({ ...label, size: ring.size }))
    : names.map((name) => ({
        ...centerLabel(name, { largest: PILL.largest, room: width - 12, most: 1 }, measure),
        radius,
      }));

  function draw(i: number) {
    // In the middle of its section, of which the first begins at the top.
    const middle = (i + 0.5) * share + turn;
    const { lines, size, radius: at } = labels[i];
    const part = { start: middle - share / 2, width: share };
    return (
      <>
        {hasPills ? (
          <path
            d={wedgePath({ inner: REACH, outer: room.outer }, part)}
            className={styles.reachable}
          />
        ) : (
          <path data-shape d={wedgePath(room.parts.band, part)} />
        )}
        <g transform={`translate(${point(at, middle)})`}>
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
          {lines.map((line, row) => (
            <text
              // oxlint-disable-next-line react/no-array-index-key -- two lines can be the same
              key={row}
              y={(row - (lines.length - 1) / 2) * size * LINE}
              fontSize={size}
            >
              {/* With a space, or the lines would be read as one word. */}
              {`${line} `}
            </text>
          ))}
        </g>
      </>
    );
  }

  return <HubLayer guide={guide} layer="stages" stages={stages} draw={draw} />;
}
