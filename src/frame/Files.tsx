import { useRef } from "react";
import styles from "./Files.module.css";

interface LoadButtonProps {
  readonly onLoad: (file: File) => void;
}

interface FileButtonsProps extends LoadButtonProps {
  readonly onSave: () => void;
  readonly onNew: () => void;
}

/** Saving the story as a file, and putting another in its place. */
export function FileButtons({ onLoad, onSave, onNew }: FileButtonsProps) {
  return (
    <div className={styles.buttons}>
      <LoadButton onLoad={onLoad} />
      <button type="button" onClick={onSave}>
        Save story
      </button>
      <button type="button" onClick={onNew}>
        New story
      </button>
    </div>
  );
}

export function LoadButton({ onLoad }: LoadButtonProps) {
  const chooser = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => chooser.current?.click()}>
        Load story
      </button>
      {/* Any file can be chosen, since phones take the ending .ts for that of a film. */}
      <input
        ref={chooser}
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
    </>
  );
}

/** Whether a file has the story as it is now. */
export function FileState({ inFile }: { readonly inFile: string | null }) {
  return (
    <output className={styles.state}>
      {inFile === null ? "● Not saved to a file" : "✓ Saved to a file"}
    </output>
  );
}
