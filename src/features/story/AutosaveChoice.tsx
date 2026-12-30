import { useId, useState } from "react";
import { PLACES, type AutosavePlace, type AutosaveState } from "../../state/autosave.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./AutosaveChoice.module.css";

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

function lastTime({ savedAt, isPending }: AutosaveState): string {
  if (savedAt === null) return "Not autosaved yet.";
  const time = new Date(savedAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `Last autosaved at ${time}${isPending ? ". A newer change is waiting." : "."}`;
}

function howItIs(state: AutosaveState): string {
  if (state.place === "off") return "Autosave is off. Nothing is kept.";
  if (state.failed) return "Autosave is unavailable. This browser refuses to keep a copy.";
  const where =
    state.place === "tab"
      ? "Only in this tab. The copy is gone when the tab closes."
      : "In this browser, on this device.";
  return `${lastTime(state)} ${where}`;
}

/** How the copies in the browser are doing, and the choice of where they are kept. */
export function AutosaveChoice({ autosave, saving }: Pick<ViewProps, "autosave" | "saving">) {
  const name = useId();
  const [isDeleted, setIsDeleted] = useState(false);
  return (
    <section aria-label="Autosave" className={styles.autosave}>
      <h2>Autosave</h2>
      <p>{howItIs(saving)}</p>
      <fieldset>
        <legend>Keep copies of this story</legend>
        {PLACES.map((place) => (
          <label key={place}>
            <input
              type="radio"
              name={name}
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
      <p>
        <strong>Privacy.</strong> Saved copies stay on this device, inside this browser. Anyone who
        can open this browser can read them. Private windows don’t keep them. Switching to another
        choice doesn’t delete them.
      </p>
      <p>
        <strong>Reports.</strong> Plotty sends reports by itself to Sentry, a service that collects
        them. When something goes wrong, they say what failed, with a short log. For some visits,
        and around each mistake, they also have how fast the page was, or a recording of where the
        pointer went, with every word and picture hidden. Your story is never in it.
      </p>
      <div className={styles.row}>
        <ConfirmButton
          label="Delete autosaved copies"
          question="Click again to delete"
          onConfirm={() => void autosave.deleteAll().then(() => setIsDeleted(true))}
        />
        <output>{isDeleted && saving.savedAt === null && !saving.failed && "Deleted."}</output>
      </div>
    </section>
  );
}
