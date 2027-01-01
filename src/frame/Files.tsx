import { useRef, type Ref } from "react";

interface UploadButtonProps {
  readonly onUpload: (file: File) => void;
}

export function UploadButton({ onUpload }: UploadButtonProps) {
  const chooser = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" onClick={() => chooser.current?.click()}>
        Upload story
      </button>
      <FileChooser ref={chooser} onUpload={onUpload} />
    </>
  );
}

interface FileChooserProps extends UploadButtonProps {
  readonly ref: Ref<HTMLInputElement>;
}

/** Asks for a file when it is clicked, which only the page does. */
export function FileChooser({ ref, onUpload }: FileChooserProps) {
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
        if (file) onUpload(file);
      }}
    />
  );
}
