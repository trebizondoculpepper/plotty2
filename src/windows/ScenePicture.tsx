import { useId, useRef, useState } from "react";
import { chooseScenePicture, pictureName, picturesOf, pictureWords } from "../model/pictures.ts";
import type { Scene } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { usePartName } from "../ui/partName.ts";
import { PictureTools } from "../ui/PictureTools.tsx";
import type { ViewProps } from "../view.ts";
import styles from "./ScenePicture.module.css";

interface ScenePictureProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  readonly onSay: (words: string) => void;
}

/** The pictures of a scene, and which of them stands for it, if any. Without any it isn't there. */
export function ScenePicture({ story, change, scene, onSay }: ScenePictureProps) {
  const name = useId();
  const own = usePartName("Picture for this scene");
  const pictures = picturesOf(story, scene.id);
  const list = useRef<HTMLDivElement>(null);
  const wordsOnly = useRef<HTMLInputElement>(null);
  // It stays after the last one is removed, since the focus is in it.
  const [hadSome, setHadSome] = useState(false);
  if (pictures.length > 0 && !hadSome) setHadSome(true);
  if (pictures.length === 0 && !hadSome) return null;
  const choose = (picture: string | null, words: string) => {
    if (attempt(story, change, (now) => chooseScenePicture(now, scene.id, picture)).ok)
      onSay(words);
  };
  return (
    <fieldset aria-label={own} className={styles.pictures}>
      <legend>Picture for this scene</legend>
      <label className={styles.choice}>
        <input
          ref={wordsOnly}
          type="radio"
          name={name}
          checked={!pictures.some(({ standsForScene }) => standsForScene)}
          onChange={() => choose(null, "Words only. The pictures stay.")}
        />
        <span>Words only</span>
      </label>
      <div ref={list} className={styles.list}>
        {pictures.map((picture, i) => {
          const { id, image, standsForScene } = picture;
          const called = pictureName(picture, i);
          const about = `${name}-${i}`;
          return (
            <div key={id} className={styles.one}>
              <label className={styles.choice}>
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
                  {pictureWords(picture)}
                </span>
              </label>
              <PictureTools
                story={story}
                change={change}
                picture={picture}
                list={list}
                rest={wordsOnly}
                onSay={onSay}
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
