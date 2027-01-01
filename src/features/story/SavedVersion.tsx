import type { AutosaveState } from "../../state/autosave.ts";
import { whenWords } from "../../ui/words.ts";
import styles from "./StoryPage.module.css";

function howItIs({ version }: AutosaveState): string {
  if (version === null) return "● You haven’t saved this story yet.";
  const saved = `Saved ${whenWords(version.at)}.`;
  return version.isNow ? `✓ ${saved} No changes since.` : `● ${saved} The story has changed since.`;
}

/** When the author last saved a version of this story, which autosave has no part in. */
export function SavedVersion({ saving }: { readonly saving: AutosaveState }) {
  return (
    <section aria-label="Last saved" className={styles.part}>
      <h2>Last saved</h2>
      <p>{howItIs(saving)}</p>
    </section>
  );
}
