import type { Story } from "../../model/story.ts";
import type { AutosaveState } from "../../state/autosave.ts";
import { count, fileSize, whenWords } from "../../ui/words.ts";
import styles from "./StoryPage.module.css";

function howItIs({ inFile, downloads: { at } }: AutosaveState): string {
  if (at === null) return "● No download requested yet.";
  if (at === "unknown") {
    const now = inFile === null ? "● Not in a file as it is now." : "✓ As in its last file.";
    return `${now} It isn’t known whether a download was requested before.`;
  }
  const requested = `Download requested ${whenWords(at)}.`;
  return inFile === null
    ? `● ${requested} The story has changed since.`
    : `✓ ${requested} No changes since.`;
}

interface StoryFileProps {
  readonly story: Story;
  readonly saving: AutosaveState;
  readonly onDownload: () => void;
}

/** When a file of the story was requested. A page can’t know if a download arrived, and says so. */
export function StoryFile({ story, saving, onDownload }: StoryFileProps) {
  const { at, failedAt } = saving.downloads;
  const { pictures } = story;
  const size = pictures.reduce((sum, { image }) => sum + image.length, 0);
  return (
    <section aria-label="Story file" className={styles.part}>
      <h2>Story file</h2>
      <p>{howItIs(saving)}</p>
      {failedAt !== null && (
        <p>The last try, {whenWords(failedAt)}, failed. The browser couldn’t make the file.</p>
      )}
      {typeof at === "number" && (
        <p>
          Plotty can’t see whether a download arrived. Look for it where your browser puts them.
        </p>
      )}
      {pictures.length > 0 && (
        <p>
          A file of it holds {count(pictures.length, "picture")},{" "}
          {pictures.length === 1 ? "which takes up" : "which take up"} {fileSize(size)}.
        </p>
      )}
      <button type="button" className={styles.away} onClick={onDownload}>
        Download story
      </button>
    </section>
  );
}
