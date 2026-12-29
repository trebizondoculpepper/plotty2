import { useConfirm } from "./useConfirm.ts";

interface ConfirmButtonProps {
  readonly label: string;
  /** What the button says until the second click. */
  readonly question: string;
  readonly onConfirm: () => void;
  /** For a label that doesn't say enough on its own. */
  readonly name?: string;
  /** Takes the question, to say it. The new words of a button aren't always read. */
  readonly onAsk?: (question: string) => void;
}

/** A button for what deletes something. It needs a second click. */
export function ConfirmButton({ label, question, onConfirm, name, onAsk }: ConfirmButtonProps) {
  const { asking, press, cancel } = useConfirm(onConfirm);
  return (
    <button
      type="button"
      aria-label={asking ? undefined : name}
      onClick={() => {
        press();
        if (!asking) onAsk?.(question);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !asking) return;
        // A window around it stays open.
        event.preventDefault();
        cancel();
      }}
    >
      {asking ? question : label}
    </button>
  );
}
