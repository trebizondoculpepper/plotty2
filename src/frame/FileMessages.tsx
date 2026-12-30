import { Dialog } from "../ui/Dialog.tsx";
import styles from "./Files.module.css";
import type { FileMessage } from "./useFiles.ts";

interface FileMessagesProps {
  readonly message: FileMessage | null;
  readonly onClose: () => void;
  readonly onSave: () => void;
}

/** What there is to say or ask after saving or loading. */
export function FileMessages({ message, onClose, onSave }: FileMessagesProps) {
  return (
    <>
      {message?.kind === "same" && (
        <Dialog
          title="No changes since you last saved"
          onClose={onClose}
          buttons={
            <>
              <button type="button" onClick={onClose}>
                Cancel
              </button>
              <button type="button" onClick={onSave}>
                Save anyway
              </button>
            </>
          }
        >
          <p>
            Nothing has changed since you last saved or loaded, so a new file would be identical to{" "}
            {message.name}.
          </p>
        </Dialog>
      )}
      {message?.kind === "unsaved" && (
        <Dialog
          title="The story wasn’t saved to a file"
          onClose={onClose}
          buttons={
            <button type="button" onClick={onClose}>
              OK
            </button>
          }
        >
          <p>The browser couldn’t make the file. Your story is still open, as it was.</p>
        </Dialog>
      )}
      {message?.kind === "refused" && (
        <Dialog
          title={`The ${message.from} wasn’t opened`}
          onClose={onClose}
          buttons={
            <button type="button" onClick={onClose}>
              OK
            </button>
          }
        >
          <p>{message.reason}</p>
          <p>Your story is as it was.</p>
        </Dialog>
      )}
      {message?.kind === "mistakes" && (
        <Dialog
          title={`The story opened, but ${message.mistakes.length.toLocaleString("en")} ${
            message.mistakes.length === 1
              ? `thing in the ${message.from} wasn’t`
              : `things in the ${message.from} weren’t`
          } right.`}
          onClose={onClose}
          buttons={
            <button type="button" onClick={onClose}>
              OK
            </button>
          }
        >
          <ul className={styles.mistakes}>
            {message.mistakes.map(({ line, problem, result }, i) => (
              // The list never changes, and two mistakes can read the same.
              // oxlint-disable-next-line react/no-array-index-key
              <li key={i}>
                Line {line}: {problem} {result}
              </li>
            ))}
          </ul>
          <p>The {message.from} itself is as it was.</p>
        </Dialog>
      )}
    </>
  );
}
