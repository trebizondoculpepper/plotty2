import { editScene, type Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./SceneCard.module.css";

interface TitleFieldProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
}

/** The title on a scene's card, which takes as many lines as it needs. */
export function TitleField({ story, change, scene }: TitleFieldProps) {
  return (
    <textarea
      rows={1}
      className={styles.title}
      aria-label={`Title of ${sceneTitle(scene)}`}
      placeholder="Untitled"
      value={scene.title}
      onChange={({ target }) => {
        // A title is one line, however it is drawn.
        const title = target.value.replace(/\s*[\r\n]+\s*/g, " ");
        attempt(story, change, (now) => editScene(now, scene.id, { title }));
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.currentTarget.closest<HTMLElement>("[data-scene]")?.focus();
      }}
    />
  );
}
