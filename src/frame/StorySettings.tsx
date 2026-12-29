import { chooseKind, type StoryKind } from "../model/storyKind.ts";
import { Dialog } from "../ui/Dialog.tsx";
import type { ViewProps } from "../view.ts";
import styles from "./SystemSettings.module.css";

const KINDS: readonly { readonly id: StoryKind; readonly name: string }[] = [
  { id: "novel", name: "Novel, with chapters and scenes" },
  { id: "play", name: "Play, with acts and scenes" },
];

interface StorySettingsProps extends Pick<ViewProps, "story" | "change"> {
  readonly onClose: () => void;
}

/** Choices about this story, which are saved in it. */
export function StorySettings({ story, change, onClose }: StorySettingsProps) {
  return (
    <Dialog
      title="Story settings"
      onClose={onClose}
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <fieldset className={styles.choice}>
        <legend>Kind of story</legend>
        {KINDS.map(({ id, name }) => (
          <label key={id}>
            <input
              type="radio"
              name="kind"
              data-focus-first={id === story.kind ? true : undefined}
              checked={id === story.kind}
              onChange={() => change((now) => chooseKind(now, id))}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <p className={styles.about}>
        It decides the words of the app. Your scenes, their order and your own titles stay as they
        are.
      </p>
    </Dialog>
  );
}
