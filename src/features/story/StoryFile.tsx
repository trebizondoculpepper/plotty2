import styles from "./StoryPage.module.css";

/**
 * Whether the story is as it was in the last file. A page can’t know if a download arrived, and says
 * no more than that.
 */
export function StoryFile({ inFile }: { readonly inFile: string | null }) {
  return (
    <section aria-label="Story file" className={styles.part}>
      <h2>Story file</h2>
      <p>{inFile === null ? "● Not saved to a file" : "✓ No changes since the last file"}</p>
    </section>
  );
}
