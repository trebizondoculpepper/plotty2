import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

/** How long a press lasts that opens the menu, in milliseconds. */
const LONG = 550;
/** A pointer that goes further than this, in pixels, doesn't press. */
const STILL = 8;

/** Opens a menu for a right-click and for a long press. The handlers go around all that has one. */
export function useMenuPress(
  /** What the pointer is over, or null where there is no menu. */
  idAt: (target: EventTarget) => string | null,
  open: (id: string, x: number, y: number) => void,
) {
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const release = () => {
    clearTimeout(press.current?.timer);
    press.current = null;
  };
  useEffect(() => () => clearTimeout(press.current?.timer), []);
  return {
    onPointerDown({ target, button, ctrlKey, clientX: x, clientY: y }: PointerEvent) {
      release();
      const id = idAt(target);
      if (id === null || button !== 0 || ctrlKey) return;
      press.current = { x, y, timer: window.setTimeout(() => open(id, x, y), LONG) };
    },
    onPointerMove({ clientX, clientY }: PointerEvent) {
      const from = press.current;
      if (from && Math.hypot(clientX - from.x, clientY - from.y) > STILL) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onPointerLeave: release,
    onContextMenu(event: MouseEvent) {
      release();
      const id = idAt(event.target);
      if (id === null) return;
      event.preventDefault();
      open(id, event.clientX, event.clientY);
    },
  };
}
