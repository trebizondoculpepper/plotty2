import { useId } from "react";
import { chooseScenePicture, pictureName, picturesOf } from "../model/pictures.ts";
import type { Scene } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { usePartName } from "../ui/partName.ts";
import type { ViewProps } from "../view.ts";
import styles from "./ScenePicture.module.css";

interface ScenePictureProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  readonly onSay: (words: string) => void;
}

/** Which of its own pictures stands for a scene, if any. A scene without pictures has no choice. */
export function ScenePicture({ story, change, scene, onSay }: ScenePictureProps) {
  const name = useId();
  const own = usePartName("Picture for this scene");
  const pictures = picturesOf(story, scene.id);
  if (pictures.length === 0) return null;
  const choose = (picture: string | null, words: string) => {
    if (attempt(story, change, (now) => chooseScenePicture(now, scene.id, picture)).ok)
      onSay(words);
  };
  return (
    <fieldset aria-label={own} className={styles.pictures}>
      <legend>Picture for this scene</legend>
      <label className={styles.choice}>
        <input
          type="radio"
          name={name}
          checked={!pictures.some(({ standsForScene }) => standsForScene)}
          onChange={() => choose(null, "Words only. The pictures stay.")}
        />
        <span>Words only</span>
      </label>
      {pictures.map((picture, i) => {
        const { id, source, image, standsForScene } = picture;
        const called = pictureName(picture, i);
        const about = `${name}-${i}`;
        return (
          <label key={id} className={styles.choice}>
            <input
              type="radio"
              name={name}
              aria-label={called}
              aria-describedby={about}
              checked={standsForScene}
              onChange={() => choose(id, `${called} stands for this scene.`)}
            />
            <span>{called}</span>
            {/* The description beside it says what it shows. */}
            <img src={image} alt="" />
            <span id={about} className={styles.source}>
              {source.trim() === "" ? "Without a description" : source}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
