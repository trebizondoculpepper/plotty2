import { placedIn } from "../../model/placement.ts";
import { chapterSizes } from "../../model/chapterSizes.ts";
import type { Story } from "../../model/story.ts";
import { divisionOf } from "../../model/storyKind.ts";
import { chapterTitle } from "../../model/titles.ts";
import { count } from "../../ui/words.ts";
import styles from "./ChapterSizes.module.css";

/** How many scenes each chapter has, in story order, and how many have no place. */
export function ChapterSizes({ story }: { readonly story: Story }) {
  const sizes = chapterSizes(story);
  const most = Math.max(1, ...sizes.map(({ scenes }) => scenes));
  const isTied = sizes.filter(({ isLargest }) => isLargest).length > 1;
  const isPlaced = placedIn(story);
  const unplaced = story.scenes.filter((scene) => !isPlaced(scene)).length;
  const name = `Scenes per ${divisionOf(story).one}`;
  return (
    <section aria-label={name} className={styles.sizes}>
      <h3>{name}</h3>
      <ol>
        {sizes.map(({ chapter, scenes, isLargest }) => (
          <li key={chapter.id}>
            <span className={styles.name}>{chapterTitle(chapter, story)}</span>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.bar} style={{ width: `${(scenes / most) * 100}%` }} />
            </span>
            <span className={styles.count}>
              {count(scenes, "scene")}
              {isLargest && <strong>{isTied ? ", tied for most" : ", the most"}</strong>}
            </span>
          </li>
        ))}
      </ol>
      <p>Unplaced: {count(unplaced, "scene")}</p>
    </section>
  );
}
