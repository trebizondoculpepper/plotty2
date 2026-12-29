import { useEffect, useState } from "react";

interface ConfirmButtonProps {
  readonly label: string;
  /** What the button says until the second click. */
  readonly question: string;
  readonly onConfirm: () => void;
  /** For a label that doesn't say enough on its own. */
  readonly name?: string;
}

/** How long the button waits for the second click, in milliseconds. */
const WAIT = 3000;

/** A button for what deletes something. It needs a second click. */
export function ConfirmButton({ label, question, onConfirm, name }: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const timer = setTimeout(() => setAsking(false), WAIT);
    return () => clearTimeout(timer);
  }, [asking]);
  return (
    <button
      type="button"
      aria-label={asking ? undefined : name}
      onClick={() => {
        setAsking(!asking);
        if (asking) onConfirm();
      }}
    >
      {asking ? question : label}
    </button>
  );
}
