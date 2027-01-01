import { useId, useState } from "react";
import {
  PLACES,
  type Autosave,
  type AutosavePlace,
  type AutosaveState,
} from "../state/autosave.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { Switch } from "../ui/Switch.tsx";
import styles from "./AutosaveChoice.module.css";
import { useReminderSwitch } from "./useSaveReminder.ts";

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
    what: "Nothing is stored. Download the story to keep your work.",
  },
};

interface AutosaveChoiceProps {
  readonly autosave: Autosave;
  readonly saving: AutosaveState;
  /** Which setting has the focus first. */
  readonly wanted: string;
}

/** Where the copies of all stories are kept, and a way to delete them. */
export function AutosaveChoice({ autosave, saving, wanted }: AutosaveChoiceProps) {
  const name = useId();
  const [isReminding, turnReminding] = useReminderSwitch();
  const [isDeleted, setIsDeleted] = useState<boolean | null>(null);
  return (
    <section aria-label="Autosave" className={styles.autosave}>
      <h3>Autosave</h3>
      <fieldset>
        <legend>Keep copies of your stories</legend>
        {PLACES.map((place) => (
          <label key={place}>
            <input
              type="radio"
              name={name}
              data-focus-first={(wanted === "autosave" && saving.place === place) || undefined}
              checked={saving.place === place}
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
      <Switch
        label="Remind me to save"
        isOn={isReminding}
        onTurn={turnReminding}
        isFirst={wanted === "reminder"}
      >
        After ten minutes of changes that are only in this page, Plotty offers to download the
        story. Off, it doesn’t. You are still told when autosave fails.
      </Switch>
      <p>
        <strong>Privacy.</strong> Saved copies stay on this device, inside this browser, with what
        Undo can bring back, such as words that you deleted. Anyone who can open this browser can
        read them. Private windows don’t keep them. Switching to another choice doesn’t delete them.
      </p>
      <p>
        <strong>Earlier states.</strong> With “Save in this browser”, Plotty also keeps how your
        story was after every five minutes of writing. It thins them out as you go on: for a day
        there is one for each hour, and for 30 days one for each day. “Delete autosaved copies”
        deletes them too.
      </p>
      <p>
        <strong>Save story.</strong> What you save yourself with “Save story” is kept in this
        browser whatever you choose here. “Delete autosaved copies” leaves it, and clearing this
        site’s data in your browser removes it.
      </p>
      <p>
        <strong>Reports.</strong> Plotty sends reports by itself only if “Send diagnostics to
        Sentry” is on, below, where they are explained. It starts off. Your story is never in it.
      </p>
      <div className={styles.row}>
        <ConfirmButton
          label="Delete autosaved copies"
          question="Click again to delete"
          onConfirm={() => void autosave.deleteAll().then(setIsDeleted)}
        />
        <output>
          {isDeleted === true && saving.savedAt === null && !saving.failed && "Deleted."}
          {isDeleted === false &&
            "This browser refused to delete all of it. What Undo can bring back may still be there."}
        </output>
      </div>
    </section>
  );
}
