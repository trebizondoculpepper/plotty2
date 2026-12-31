import { useState, useSyncExternalStore } from "react";
import { areToursOn, onToursChange, resetTours, turnTours } from "../state/tours.ts";
import { turnPointers, useThemedPointers } from "../theme/pointers.ts";
import { chooseSkin, SKINS, SYSTEM, useSkinChoice } from "../theme/skins.ts";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { AutosaveChoice } from "./AutosaveChoice.tsx";
import { InspectorStart } from "./InspectorStart.tsx";
import { Diagnostics } from "./Diagnostics.tsx";
import { Switch } from "../ui/Switch.tsx";
import type { SeveralInspectorsProps } from "./SeveralInspectors.tsx";
import styles from "./SystemSettings.module.css";

/** What can be changed here. */
export type Setting =
  | "skin"
  | "pointers"
  | "tours"
  | "resetTours"
  | "inspectors"
  | "severalInspectors"
  | "autosave"
  | "diagnostics";

interface SystemSettingsProps {
  readonly inspectors: Omit<SeveralInspectorsProps, "isWanted">;
  /** Which of them has the focus first. */
  readonly wanted: Setting;
  readonly onClose: () => void;
  readonly autosave: Autosave;
  readonly saving: AutosaveState;
}

/** Choices about the app. This device remembers them, and they never go into a story. */
export function SystemSettings(props: SystemSettingsProps) {
  const { wanted, onClose, autosave, saving, inspectors } = props;
  const skin = useSkinChoice();
  const hasPointers = useThemedPointers();
  const hasTours = useSyncExternalStore(onToursChange, areToursOn);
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
        {[...SKINS, { id: SYSTEM, name: "System" }].map(({ id, name }) => (
          <label key={id}>
            <input
              type="radio"
              name="skin"
              data-focus-first={(wanted === "skin" && id === skin) || undefined}
              checked={id === skin}
              onChange={() => chooseSkin(id)}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <p className={styles.about}>
        What the app looks like. System is Paper on a light device and Neon on a dark one. It is
        remembered on this device, and changes no story.
      </p>
      <Switch
        label="Themed pointers"
        isOn={hasPointers}
        onTurn={turnPointers}
        isFirst={wanted === "pointers"}
      >
        Each skin has a mouse pointer of its own. Off, the pointer of your computer shows.
      </Switch>
      <Switch
        label="Enable guided tours"
        isOn={hasTours}
        onTurn={turnTours}
        isFirst={wanted === "tours"}
      >
        Short messages that explain each view once. Off, none shows, and Plotty remembers which ones
        you have seen.
      </Switch>
      <div className={styles.reset}>
        <button
          type="button"
          data-focus-first={wanted === "resetTours" || undefined}
          onClick={() => {
            resetTours();
            // The notice about autosave is a message of the same kind.
            autosave.tellAgain();
            setIsReset(true);
          }}
        >
          Reset guided tours
        </button>
        <output>
          {isReset &&
            (hasTours
              ? "The guided tours start again."
              : "The guided tours start again once they are enabled.")}
        </output>
      </div>
      <InspectorStart {...inspectors} wanted={wanted} />
      <AutosaveChoice autosave={autosave} saving={saving} isWanted={wanted === "autosave"} />
      <Diagnostics isWanted={wanted === "diagnostics"} />
    </Dialog>
  );
}
