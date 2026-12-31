import type { Story } from "../../model/story.ts";
import { count, fileSize } from "../../ui/words.ts";
import styles from "./StoryPage.module.css";

interface StoryFileProps {
  readonly story: Story;
  readonly inFile: string | null;
}

/**
 * Whether the story is as it was in the last file. A page can’t know if a download arrived, and says
 * no more than that.
 */
export function StoryFile({ story, inFile }: StoryFileProps) {
  const { pictures } = story;
  const size = pictures.reduce((sum, { image }) => sum + image.length, 0);
  return (
    <section aria-label="Story file" className={styles.part}>
      <h2>Story file</h2>
      <p>{inFile === null ? "● Not saved to a file" : "✓ No changes since the last file"}</p>
      {pictures.length > 0 && (
        <p>
          A file of it holds {count(pictures.length, "picture")},{" "}
          {pictures.length === 1 ? "which takes up" : "which take up"} {fileSize(size)}.
        </p>
      )}
    </section>
  );
}
