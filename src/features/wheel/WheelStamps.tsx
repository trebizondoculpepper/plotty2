import { STAMP_LOOKS, stampName, type Stamp } from "../../model/stamps.ts";
import { point } from "./geometry.ts";
import { MOST_STAMPS, STAMP, type StampPlace } from "./stampPlaces.ts";
import styles from "./WheelStamps.module.css";

interface WheelStampsProps {
  readonly scene: string;
  readonly stamps: readonly Stamp[];
  readonly placeOf: (i: number) => StampPlace;
}

/** The stamps on a scene of the wheel, which are never turned. */
export function WheelStamps({ scene, stamps, placeOf }: WheelStampsProps) {
  if (stamps.length === 0) return null;
  const rest = stamps.slice(MOST_STAMPS);
  const at = (i: number) => {
    const { radius, angle } = placeOf(i);
    return `translate(${point(radius, angle)})`;
  };
  return (
    // The name of the scene says them to a screen reader.
    <g data-stamps-of={scene} aria-hidden="true">
      {stamps.slice(0, MOST_STAMPS).map((stamp, i) => (
        <g key={stamp.kind} data-stamp={stamp.kind} transform={at(i)} className={styles.stamp}>
          <title>{stampName(stamp)}</title>
          <circle r={STAMP + 0.75} className={styles.edge} />
          <circle r={STAMP - 1} />
          <text className={styles.sign} fontSize={stamp.kind === "words" ? 9 : 12}>
            {STAMP_LOOKS[stamp.kind].sign}
          </text>
        </g>
      ))}
      {rest.length > 0 && (
        <g transform={at(MOST_STAMPS)}>
          <title>{rest.map(stampName).join(", ")}</title>
          <text fontSize={10}>+{rest.length}</text>
        </g>
      )}
    </g>
  );
}
