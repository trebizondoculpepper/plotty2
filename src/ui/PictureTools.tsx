import type { RefObject } from "react";
import { namePicture, pictureName, picturesOf, removePicture } from "../model/pictures.ts";
import type { Picture } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { DraftField } from "./DraftField.tsx";
import { focusBeside } from "./focusBeside.ts";
import styles from "./Pictures.module.css";

interface PictureToolsProps extends Pick<ViewProps, "story" | "change"> {
  readonly picture: Picture;
  /** What holds one item for each picture of the same thing. */
  readonly list: RefObject<HTMLElement | null>;
  /** What gets the focus once the last one is gone. */
  readonly rest: RefObject<HTMLElement | null>;
  readonly onSay: (words: string) => void;
}

/** The name of a picture, in a field, and the button that takes it out of the story. */
export function PictureTools({ story, change, picture, list, rest, onSay }: PictureToolsProps) {
  const at = picturesOf(story, picture.of).findIndex(({ id }) => id === picture.id);
  const called = pictureName(picture, at);
  return (
    <div className={styles.tools}>
      <DraftField
        label="Name"
        where={called}
        value={picture.name}
        placeholder={`Picture ${at + 1}`}
        onSave={(name) => {
          attempt(story, change, (now) => namePicture(now, picture.id, name));
          return null;
        }}
      />
      <button
        type="button"
        aria-label={`Remove ${called}`}
        onClick={() => {
          if (!focusBeside(list.current, at)) rest.current?.focus();
          if (attempt(story, change, (now) => removePicture(now, picture.id)).ok)
            onSay(`${called} removed. Undo brings it back.`);
        }}
      >
        Remove
      </button>
    </div>
  );
}
