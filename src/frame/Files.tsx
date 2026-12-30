import { useRef, type Ref } from "react";
import styles from "./Files.module.css";

interface LoadButtonProps {
  readonly onLoad: (file: File) => void;
}

export function LoadButton({ onLoad }: LoadButtonProps) {
  const chooser = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => chooser.current?.click()}>
        Load story
      </button>
      <FileChooser ref={chooser} onLoad={onLoad} />
    </>
  );
}

interface FileChooserProps extends LoadButtonProps {
  readonly ref: Ref<HTMLInputElement>;
}

/** Asks for a file when it is clicked, which only the page does. */
export function FileChooser({ ref, onLoad }: FileChooserProps) {
  // Any file can be chosen, since phones take the ending .ts for that of a film.
  return (
    <input
      ref={ref}
      type="file"
      hidden
      aria-label="Story file"
      onChange={({ target }) => {
        const [file] = target.files ?? [];
        // Otherwise choosing the same file again would do nothing.
        target.value = "";
        if (file) onLoad(file);
      }}
    />
  );
}

/**
 * Whether the story is as it was in the last file. A page can’t know if a download arrived, and says
 * no more than that.
 */
export function FileState({ inFile }: { readonly inFile: string | null }) {
  return (
    <span className={styles.state}>
      {inFile === null ? "● Not saved to a file" : "✓ No changes since the last file"}
    </span>
  );
}
