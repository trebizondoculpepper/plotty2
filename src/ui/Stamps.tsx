// Letters with a colour, which no image is needed for.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { stampName, stampSign, stampsOf } from "../model/stamps.ts";
import type { Scene, Story } from "../model/story.ts";
import { stampLook } from "./stampLook.ts";
import styles from "./Stamps.module.css";

/** The stamps on a scene. A double click on one removes it, which useStamping.ts sees to. */
export function Stamps({ story, scene }: { readonly story: Story; readonly scene: Scene }) {
  const stamps = stampsOf(story, scene);
  if (stamps.length === 0) return null;
  return (
    <span data-stamps-of={scene.id} className={styles.stamps}>
      {stamps.map((stamp) => (
        <span
          key={stamp.tag.id}
          {...stampLook(stamp.tag)}
          role="img"
          aria-label={`Stamp: ${stampName(stamp)}`}
          title={stampName(stamp)}
          data-stamp={stamp.tag.id}
          className={`${styles.stamp} ${styles.sticker}`}
        >
          {stampSign(stamp.tag)}
        </span>
      ))}
    </span>
  );
}
