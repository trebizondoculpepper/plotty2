import { useEffect, useState } from "react";

/** How long it waits for the second click, in milliseconds. */
const WAIT = 3000;

/** For what deletes something: the first press asks, and the second one does it. */
export function useConfirm(onConfirm: () => void) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const timer = setTimeout(() => setAsking(false), WAIT);
    return () => clearTimeout(timer);
  }, [asking]);
  return {
    asking,
    cancel: () => setAsking(false),
    press: () => {
      setAsking(!asking);
      if (asking) onConfirm();
    },
  };
}
