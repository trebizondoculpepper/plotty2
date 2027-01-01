import { STAMP_LOOKS, stampName } from "../../model/stamps.ts";
import { point } from "./geometry.ts";
import { STAMP, type StampRow } from "./stampPlaces.ts";
import styles from "./WheelStamps.module.css";

interface WheelStampsProps {
  readonly scene: string;
  readonly row: StampRow;
}

/** The stamps on a scene of the wheel, which are never turned. */
export function WheelStamps({ scene, row: { shown, hidden, placeOf } }: WheelStampsProps) {
  if (shown.length + hidden.length === 0) return null;
  const at = (i: number) => {
    const { radius, angle } = placeOf(i);
    return `translate(${point(radius, angle)})`;
  };
  return (
    // The name of the scene says them to a screen reader.
    <g data-stamps-of={scene} aria-hidden="true">
      {shown.map((stamp, i) => (
        <g key={stamp.kind} data-stamp={stamp.kind} transform={at(i)} className={styles.stamp}>
          <title>{stampName(stamp)}</title>
          <circle r={STAMP + 0.75} className={styles.edge} />
          <circle r={STAMP - 1} />
          <text className={styles.sign} fontSize={stamp.kind === "words" ? 9 : 12}>
            {STAMP_LOOKS[stamp.kind].sign}
          </text>
        </g>
      ))}
      {hidden.length > 0 && (
        <g transform={at(shown.length)}>
          <title>{hidden.map(stampName).join(", ")}</title>
          <text fontSize={10}>+{hidden.length}</text>
        </g>
      )}
    </g>
  );
}
