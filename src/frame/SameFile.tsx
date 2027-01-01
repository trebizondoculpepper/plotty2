import { Dialog } from "../ui/Dialog.tsx";

interface SameFileProps {
  readonly name: string;
  readonly onClose: () => void;
  readonly onSave: () => void;
}

/** Asks whether to download a file that would be the same as the last one. */
export function SameFile({ name, onClose, onSave }: SameFileProps) {
  return (
    <Dialog
      title="No changes since your last file"
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={onSave}>
            Download anyway
          </button>
        </>
      }
    >
      <p>
        Nothing has changed since you last downloaded or loaded the story, so a new file would be
        identical to {name}.
      </p>
    </Dialog>
  );
}
