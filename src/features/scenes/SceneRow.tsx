// A line holds more than the words of an option.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import type { Quarter } from "../../model/quarters.ts";
import type { Scene, Story } from "../../model/story.ts";
import { chapterPlace, sceneTitle } from "../../model/titles.ts";
import { scenePaint } from "../../ui/paint.ts";
import { placeId } from "../../ui/sceneMoves.ts";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { useMovableScene } from "../../ui/useMovableScene.ts";
import type { Selecting } from "../../ui/useSelection.ts";
import look from "./SceneCard.module.css";
import styles from "./SceneRow.module.css";

interface SceneRowProps {
  readonly story: Story;
  readonly scene: Scene;
  readonly selecting: Selecting;
  readonly quarter: Quarter | undefined;
  readonly isCurrent: boolean;
  readonly isFaded: boolean;
  /** Whether the author came here to see this scene. */
  readonly isStart: boolean;
}

/** A scene as one line of the list. */
export function SceneRow({ story, scene, selecting, quarter, ...is }: SceneRowProps) {
  const { id } = scene;
  const { moveProps } = useMovableScene(id);
  const { className, ...move } = moveProps;
  return (
    <div
      {...selecting.sceneProps(id)}
      {...move}
      role="option"
      aria-selected={selecting.selected.includes(id)}
      aria-current={is.isCurrent}
      aria-describedby={placeId(id)}
      data-dimmed={is.isFaded}
      data-start={is.isStart}
      className={`${styles.row} ${className}`}
    >
      <SceneGrip />
      <span {...scenePaint(scene.color, quarter)} className={`${look.card} ${styles.mark}`} />
      <span className={styles.title}>{sceneTitle(scene)}</span>
      <Stamps story={story} scene={scene} />
      <IdeaBulb link={{ kind: "scene", id: scene.id }} name={sceneTitle(scene)} isInOption />
      {/* The heading of its list says it to a screen reader. */}
      <span aria-hidden="true" className={styles.where}>
        {chapterPlace(story, scene.chapter)}
      </span>
    </div>
  );
}
