import { useId, useState } from "react";
import {
  PLACES,
  type Autosave,
  type AutosavePlace,
  type AutosaveState,
} from "../state/autosave.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import styles from "./AutosaveMenu.module.css";

const CHOICES: Readonly<Record<AutosavePlace, { readonly name: string; readonly what: string }>> = {
  browser: {
    name: "Save in this browser",
    what: "Kept on this device until you delete it. Survives closing the tab and restarting the computer.",
  },
  tab: {
    name: "This tab only",
    what: "Kept only while this tab stays open. It survives a refresh, and is gone when you close the tab. Best on a shared computer.",
  },
  off: {
    name: "Off",
    what: "Nothing is stored. Save the story to a file to keep your work.",
  },
};

function words({ place, savedAt, failed }: AutosaveState): string {
  if (place === "off") return "autosave off";
  if (failed) return "autosave unavailable";
  if (savedAt === null) return place === "tab" ? "autosave: this tab only" : "autosave on";
  const time = new Date(savedAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `autosaved ${time}${place === "tab" ? " (this tab only)" : ""}`;
}

interface AutosaveMenuProps {
  readonly autosave: Autosave;
  readonly state: AutosaveState;
}

/** How the copies in the browser are doing, and the choice of where they are kept. */
export function AutosaveMenu({ autosave, state }: AutosaveMenuProps) {
  const id = useId();
  const [deleted, setDeleted] = useState(false);
  return (
    <div className={styles.state}>
      <span id={`${id}-state`}>{words(state)}</span>
      {/* Only a failure is worth interrupting for. The time changes too often. */}
      <output className={styles.unseen}>
        {state.failed && state.place !== "off" && "Autosave is unavailable."}
      </output>
      <button type="button" popoverTarget={id} aria-describedby={`${id}-state`}>
        Autosave
      </button>
      <section
        id={id}
        popover="auto"
        aria-label="Autosave"
        className={styles.menu}
        onToggle={() => setDeleted(false)}
      >
        <fieldset>
          <legend>Keep copies of this story</legend>
          {PLACES.map((place) => (
            <label key={place}>
              <input
                type="radio"
                name={id}
                checked={state.place === place}
                onChange={() => autosave.choosePlace(place)}
              />
              <span>
                <strong>{CHOICES[place].name}</strong>
                <br />
                {CHOICES[place].what}
              </span>
            </label>
          ))}
        </fieldset>
        <p>
          <strong>Privacy.</strong> Saved copies stay on this device, inside this browser, and
          nothing is sent anywhere. Anyone who can open this browser can read them. Private windows
          don’t keep them. Switching to another choice doesn’t delete them.
        </p>
        <div className={styles.row}>
          <ConfirmButton
            label="Delete autosaved copies"
            question="Click again to delete"
            onConfirm={() => void autosave.deleteAll().then(() => setDeleted(true))}
          />
          <output>{deleted && !state.failed && "Deleted."}</output>
        </div>
        <button type="button" popoverTarget={id} popoverTargetAction="hide">
          Close
        </button>
      </section>
    </div>
  );
}

/** Says once that copies are kept, and where. */
export function AutosaveNews({ autosave }: { readonly autosave: Autosave }) {
  return (
    <section aria-label="About autosave" className={styles.notice}>
      <p>
        Autosave is on: a copy of your work is now kept in this browser, on this device only. Using
        a shared computer? Keep it to this tab only, or turn it off.
      </p>
      <div className={styles.row}>
        <button type="button" onClick={() => autosave.choosePlace("tab")}>
          This tab only
        </button>
        <button type="button" onClick={() => autosave.choosePlace("off")}>
          Turn autosave off
        </button>
        <button type="button" onClick={autosave.tell}>
          Got it
        </button>
      </div>
    </section>
  );
}

/** Says what was wrong with copies when the page opened. */
export function CopyProblems({ problems }: { readonly problems: readonly string[] }) {
  const [seen, setSeen] = useState(false);
  if (seen || problems.length === 0) return null;
  return (
    <section aria-label="Autosaved copies" className={styles.notice}>
      <div role="alert">
        {problems.map((problem) => (
          <p key={problem}>{problem}</p>
        ))}
      </div>
      <button type="button" onClick={() => setSeen(true)}>
        OK
      </button>
    </section>
  );
}
