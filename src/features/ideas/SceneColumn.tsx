import { placedIn } from "../../model/placement.ts";
import type { Ref } from "react";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene, Story } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { dropProps, type DropPlace } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";

interface SceneColumnProps {
  readonly story: Story;
  /** Where a card is held. */
  readonly over: DropPlace | null;
  /** The part that scrolls. */
  readonly listRef: Ref<HTMLDivElement>;
  readonly onScroll: () => void;
}

/** Where ideas are dropped to become scenes, or a part of one. The menu of an idea does the same. */
export function SceneColumn({ story, over, listRef, onScroll }: SceneColumnProps) {
  const scenes = storyOrder(story);
  const isPlaced = placedIn(story);
  const group = (name: string, own: readonly Scene[]) =>
    own.length > 0 && (
      <>
        <h3>{name}</h3>
        <ul aria-label={name}>
          {own.map((scene) => (
            <li key={scene.id} {...dropProps({ kind: "scene", id: scene.id }, over)}>
              {sceneTitle(scene)}
            </li>
          ))}
        </ul>
      </>
    );
  return (
    <section aria-label="Turn into scenes" className={styles.column}>
      <h2>Turn into scenes</h2>
      <p {...dropProps({ kind: "new" }, over)}>+ New unplaced scene, drop an idea here</p>
      {/* So that the keys can scroll it. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div ref={listRef} tabIndex={0} onScroll={onScroll}>
        {group(
          "Unplaced scenes",
          scenes.filter((scene) => !isPlaced(scene)),
        )}
        {group("Placed scenes", scenes.filter(isPlaced))}
      </div>
    </section>
  );
}
