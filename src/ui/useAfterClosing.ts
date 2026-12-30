import { useEffect, useEffectEvent, useRef } from "react";

/**
 * For what takes the focus, such as the Scene Inspector, and so has to wait until a menu is gone. Gives a
 * function that takes what to do then.
 */
export function useAfterClosing(isOpen: boolean): (run: () => void) => void {
  const waiting = useRef<(() => void) | null>(null);
  const onClosed = useEffectEvent(() => {
    const run = waiting.current;
    waiting.current = null;
    run?.();
  });
  useEffect(() => {
    if (!isOpen) onClosed();
  }, [isOpen]);
  return (run) => {
    waiting.current = run;
  };
}
