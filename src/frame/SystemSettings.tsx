import { chooseSkin, SKINS, useSkin } from "../theme/skins.ts";
import { Dialog } from "../ui/Dialog.tsx";
import styles from "./SystemSettings.module.css";

/** Choices about the app. This device remembers them, and they never go into a story. */
export function SystemSettings({ onClose }: { readonly onClose: () => void }) {
  const skin = useSkin();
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
    </Dialog>
  );
}
