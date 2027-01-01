import { isUnsaved, type AutosaveState } from "../../state/autosave.ts";
import { whenWords } from "../../ui/words.ts";
import styles from "./StoryPage.module.css";

function lastTime({ savedAt }: AutosaveState): string {
  return savedAt === null ? "Not autosaved yet." : `Last autosaved ${whenWords(savedAt)}.`;
}

function howItIs(state: AutosaveState): string {
  const { place, failed, savedAt, isPending, leftOut } = state;
  if (place === "off" || failed) {
    const why =
      place === "off"
        ? "Autosave is off. Nothing is kept by itself."
        : `Autosave is unavailable. This browser refuses to keep a copy.${savedAt === null ? "" : ` ${lastTime(state)}`}`;
    return isUnsaved(state)
      ? `${why} Your latest changes are only in this page, and are lost when it closes.`
      : why;
  }
  const waiting = savedAt !== null && isPending ? " A newer change is waiting." : "";
  const where =
    place === "tab"
      ? "Only in this tab. The copy is gone when the tab closes."
      : "In this browser, on this device.";
  const missing = leftOut.length > 0 ? " It lacks pictures that there was no room for." : "";
  return `${lastTime(state)}${waiting} ${where}${missing}`;
}

interface AutosaveStatusProps {
  readonly saving: AutosaveState;
  /** Opens the choice of where copies are kept, which is about every story. */
  readonly onSettings: () => void;
}

/** How the copy of this story in the browser is doing. */
export function AutosaveStatus({ saving, onSettings }: AutosaveStatusProps) {
  return (
    <section aria-label="Autosave" className={styles.part}>
      <h2>Autosave</h2>
      <p>{howItIs(saving)}</p>
      {(saving.place === "browser" || saving.version) && (
        <p>
          Clearing this site’s data in your browser removes every story that Plotty keeps there,
          also what you saved, with its history and what Undo can bring back. Files that you
          downloaded stay.
        </p>
      )}
      <button type="button" className={styles.away} onClick={onSettings}>
        Autosave settings…
      </button>
    </section>
  );
}
