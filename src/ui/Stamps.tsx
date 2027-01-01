// Letters with a colour, which no image is needed for.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { STAMP_LOOKS, stampName } from "../model/stamps.ts";
import type { Scene } from "../model/story.ts";
import styles from "./Stamps.module.css";

/** The stamps on a scene. A double click on one removes it, which useStamping.ts sees to. */
export function Stamps({ scene }: { readonly scene: Scene }) {
  if (scene.stamps.length === 0) return null;
  return (
    <span data-stamps-of={scene.id} className={styles.stamps}>
      {scene.stamps.map((stamp) => (
        <span
          key={stamp.kind}
          role="img"
          aria-label={`Stamp: ${stampName(stamp)}`}
          title={stampName(stamp)}
          data-stamp={stamp.kind}
          className={`${styles.stamp} ${styles.sticker}`}
        >
          {STAMP_LOOKS[stamp.kind].sign}
        </span>
      ))}
    </span>
  );
}
