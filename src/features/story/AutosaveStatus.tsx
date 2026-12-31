import type { AutosaveState } from "../../state/autosave.ts";
import styles from "./StoryPage.module.css";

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
  const missing = state.leftOut.length > 0 ? " It lacks pictures that there was no room for." : "";
  return `${lastTime(state)} ${where}${missing}`;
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
      <button type="button" className={styles.away} onClick={onSettings}>
        Autosave settings…
      </button>
    </section>
  );
}
