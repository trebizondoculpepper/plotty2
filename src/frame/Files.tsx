import { useRef, type Ref } from "react";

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
