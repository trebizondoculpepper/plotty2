import { Said } from "./Said.tsx";
import { useConfirm } from "./useConfirm.ts";

interface ConfirmButtonProps {
  readonly label: string;
  /** What the button says until the second click. */
  readonly question: string;
  readonly onConfirm: () => void;
  /** For a label that doesn't say enough on its own. */
  readonly name?: string;
  /** What a screen reader is asked, where the question on the button doesn't say enough. */
  readonly asks?: string;
}

/** A button for what deletes something. It needs a second click. */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  name,
  asks = question,
}: ConfirmButtonProps) {
  const { asking, press, cancel, leave } = useConfirm(onConfirm);
  return (
    <>
      <button
        type="button"
        aria-label={asking ? undefined : name}
        onClick={press}
        onBlur={leave}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !asking) return;
          // A window around it stays open.
          event.preventDefault();
          cancel();
        }}
      >
        {asking ? question : label}
      </button>
      {/* The new words of a button aren't always read. */}
      <Said>{asking ? `${asks} Press again to confirm.` : ""}</Said>
    </>
  );
}
