import { useId } from "react";
import { Dialog } from "./Dialog.tsx";

interface StampWordsProps {
  readonly onDone: (words: string) => void;
  readonly onClose: () => void;
}

/** Asks for the words of a stamp. */
export function StampWords({ onDone, onClose }: StampWordsProps) {
  const form = useId();
  return (
    <Dialog
      title="Stamp text"
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Stamp
          </button>
        </>
      }
    >
      <form
        id={form}
        onSubmit={(event) => {
          event.preventDefault();
          const words = new FormData(event.currentTarget).get("words");
          onDone(typeof words === "string" ? words : "");
        }}
      >
        <label>
          Words for the stamp Aa{" "}
          <input data-focus-first type="text" name="words" autoComplete="off" />
        </label>
      </form>
    </Dialog>
  );
}
