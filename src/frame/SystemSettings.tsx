import { useState } from "react";
import { resetTips } from "../state/tips.ts";
import { chooseSkin, SKINS, useSkin } from "../theme/skins.ts";
import { Dialog } from "../ui/Dialog.tsx";
import styles from "./SystemSettings.module.css";

interface SystemSettingsProps {
  readonly onClose: () => void;
  /** Shows the notice about autosave again. */
  readonly onTellAgain: () => void;
}

/** Choices about the app. This device remembers them, and they never go into a story. */
export function SystemSettings({ onClose, onTellAgain }: SystemSettingsProps) {
  const skin = useSkin();
  const [isReset, setIsReset] = useState(false);
  return (
    <Dialog
      title="System settings"
      onClose={onClose}
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <fieldset className={styles.choice}>
        <legend>Skin</legend>
        {SKINS.map(({ id, name }) => (
          <label key={id}>
            <input
              type="radio"
              name="skin"
              data-focus-first={id === skin ? true : undefined}
              checked={id === skin}
              onChange={() => chooseSkin(id)}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <p className={styles.about}>
        What the app looks like. It is remembered on this device, and changes no story.
      </p>
      <div className={styles.tips}>
        <button
          type="button"
          onClick={() => {
            resetTips();
            onTellAgain();
            setIsReset(true);
          }}
        >
          Reset tips
        </button>
        <output>{isReset && "Tips show again until you close them."}</output>
      </div>
    </Dialog>
  );
}
