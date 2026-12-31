import { useContext } from "react";
import type { Belonging } from "../../model/story.ts";
import { BulbShape } from "../../ui/BulbShape.tsx";
import { IdeaLightsContext, linkedWords } from "../../ui/ideaLights.ts";
import { point } from "./geometry.ts";
import type { BulbPlace } from "./stampPlaces.ts";
import styles from "./WheelStamps.module.css";

interface WheelBulbProps {
  readonly link: Belonging;
  /** None without linked ideas. */
  readonly place: BulbPlace | null;
}

/** The lightbulb on a scene or chapter of the wheel, for the pointer. The name and the menu of that have the same. */
export function WheelBulb({ link, place }: WheelBulbProps) {
  const { counts, onOpen } = useContext(IdeaLightsContext);
  if (!place) return null;
  const { radius, angle, size } = place;
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the menu has it for the keys
    <g
      data-bulb={link.id}
      aria-hidden="true"
      transform={`translate(${point(radius, angle)})`}
      className={styles.bulb}
      onClick={() => onOpen(link)}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <title>{linkedWords(counts.get(link.id) ?? 0)}</title>
      <circle r={size} />
      <g transform={`scale(${(size * 1.4) / 16})`}>
        <BulbShape />
      </g>
    </g>
  );
}
