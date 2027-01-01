import type { AutosaveState } from "../../state/autosave.ts";
import { whenWords } from "../../ui/words.ts";
import styles from "./StoryPage.module.css";

function howItIs({ version }: AutosaveState): string {
  if (version === null) return "● You haven’t saved this story yet.";
  const saved = `Saved ${whenWords(version.at)}.`;
  return version.isNow ? `✓ ${saved} No changes since.` : `● ${saved} The story has changed since.`;
}

interface SavedVersionProps {
  readonly saving: AutosaveState;
  readonly onSave: () => void;
  /** Opens My Stories. */
  readonly onStories: () => void;
}

/** When the author last saved a version of this story, which autosave has no part in. */
export function SavedVersion({ saving, onSave, onStories }: SavedVersionProps) {
  return (
    <section aria-label="My Stories" className={styles.part}>
      <h2>My Stories</h2>
      <p>{howItIs(saving)}</p>
      <p>
        “Save story” keeps the story as it is now, on this browser. Later changes and autosave leave
        what you saved as it was.
      </p>
      <button type="button" data-tour="save-story" className={styles.away} onClick={onSave}>
        Save story
      </button>
      <p>“Open story” shows all stories in this browser. The one that is open stays as it is.</p>
      <button type="button" data-tour="open-story" className={styles.away} onClick={onStories}>
        Open story
      </button>
    </section>
  );
}
