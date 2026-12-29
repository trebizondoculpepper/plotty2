import { useConfirm } from "./useConfirm.ts";

interface ConfirmButtonProps {
  readonly label: string;
  /** What the button says until the second click. */
  readonly question: string;
  readonly onConfirm: () => void;
  /** For a label that doesn't say enough on its own. */
  readonly name?: string;
}

/** A button for what deletes something. It needs a second click. */
export function ConfirmButton({ label, question, onConfirm, name }: ConfirmButtonProps) {
  const { asking, press } = useConfirm(onConfirm);
  return (
    <button type="button" aria-label={asking ? undefined : name} onClick={press}>
      {asking ? question : label}
    </button>
  );
}
