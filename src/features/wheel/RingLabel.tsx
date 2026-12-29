import { alongRadius, RING, type Band } from "./geometry.ts";
import { LINE, type Label } from "./labels.ts";

interface RingLabelProps {
  readonly label: Label;
  /** Of the middle of the scene, from 0 to 360. */
  readonly angle: number;
  readonly ring?: Band;
}

/** The title of a scene, along the radius and never upside down. */
export function RingLabel({ label, angle, ring = RING }: RingLabelProps) {
  const { size, lines, length } = label;
  const { turn, side } = alongRadius(angle);
  const center = side * (ring.outer - 8 - length / 2);
  return (
    <text transform={`rotate(${turn.toFixed(2)})`} fontSize={size}>
      {lines.map((line, i) => (
        // Two lines can have the same words.
        // oxlint-disable-next-line react/no-array-index-key
        <tspan
          key={i}
          x={center.toFixed(2)}
          y={((i - (lines.length - 1) / 2) * size * LINE).toFixed(2)}
        >
          {line}
        </tspan>
      ))}
    </text>
  );
}
