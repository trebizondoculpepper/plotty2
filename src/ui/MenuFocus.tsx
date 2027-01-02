import { useEffect, useRef } from "react";

/**
 * Gives the focus to the item that a menu marks when it opens. It stands in the popover of each menu.
 *
 * A button that is pressed with `Return`, or by a screen reader, gives a click without a pointer. The
 * library then waits a frame before it moves the focus to the item, and leaves it out if anything has
 * moved the focus meanwhile. Its own popover does that, with the menu as a whole. So the item was only
 * marked, and `Return` did nothing.
 */
export function MenuFocus() {
  const here = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    // After the library had its turn, and with its items on the page.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const menu = here.current?.parentElement?.querySelector("[role=menu]");
        // With the mouse no item is marked. An arrow key can have moved it already.
        if (menu && document.activeElement === menu)
          menu.querySelector<HTMLElement>("[data-focused]")?.focus();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <span ref={here} hidden />;
}
