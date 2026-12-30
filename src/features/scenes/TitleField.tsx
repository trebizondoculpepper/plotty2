import { useRef } from "react";
import { editScene, type Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./SceneCard.module.css";

interface TitleFieldProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  /** For a card that is little more than its title: a double click opens the scene, and a right-click its menu, unless the author is writing in the title already. */
  readonly onOpen?: () => void;
}

/** The title on a scene's card, which takes as many lines as it needs. */
export function TitleField({ story, change, scene, onOpen }: TitleFieldProps) {
  const isWriting = useRef(false);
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
      onPointerDown={({ currentTarget }) => {
        // The menu of the scene looks for this, before the press gives the field the focus.
        const isIdle = onOpen !== undefined && document.activeElement !== currentTarget;
        currentTarget.toggleAttribute("data-idle", isIdle);
      }}
      onMouseDown={({ currentTarget, detail }) => {
        if (detail === 1) isWriting.current = document.activeElement === currentTarget;
      }}
      onDoubleClick={({ currentTarget }) => {
        if (!onOpen || isWriting.current) return;
        // The focus comes back to the scene afterwards.
        currentTarget.closest<HTMLElement>("[data-scene]")?.focus();
        onOpen();
      }}
      onKeyDown={(event) => {
        event.currentTarget.removeAttribute("data-idle");
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.currentTarget.closest<HTMLElement>("[data-scene]")?.focus();
      }}
    />
  );
}
