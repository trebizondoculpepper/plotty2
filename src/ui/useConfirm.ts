import { useEffect, useRef, useState } from "react";

/** How long it waits for the second press without the focus, in milliseconds. */
const WAIT = 3000;

/**
 * For what deletes something: the first press asks, and the second one does it. It waits for as long
 * as the button has the focus, since nobody should have to hurry.
 */
export function useConfirm(onConfirm: () => void) {
  const [asking, setAsking] = useState(false);
  const pressed = useRef<Element | null>(null);
  useEffect(() => {
    if (!asking) return undefined;
    // In some browsers a click doesn't give a button the focus.
    const timer = setTimeout(() => {
      if (pressed.current === null || document.activeElement !== pressed.current) setAsking(false);
    }, WAIT);
    return () => clearTimeout(timer);
  }, [asking]);
  return {
    asking,
    cancel: () => setAsking(false),
    /** For when the focus goes elsewhere. It is still there when only the window loses it. */
    leave: () => {
      if (document.activeElement !== pressed.current) setAsking(false);
    },
    press: () => {
      pressed.current = document.activeElement;
      setAsking(!asking);
      if (asking) onConfirm();
    },
  };
}
