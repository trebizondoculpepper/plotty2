import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

/** How long a press lasts that opens the menu, in milliseconds. */
const LONG = 550;
/** A pointer that goes further than this, in pixels, doesn't press. */
const STILL = 8;

/** How far from the corner of the thing the menu opens with the keyboard, in pixels. */
const INSIDE = 16;

/** Opens a menu for a right-click, for a long press, and for the menu key or Shift+F10. The handlers go around all that has one. */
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
    onKeyDown(event: KeyboardEvent) {
      const { key, shiftKey, target } = event;
      if (key !== "ContextMenu" && !(key === "F10" && shiftKey)) return;
      const id = event.defaultPrevented ? null : idAt(target);
      if (id === null || !(target instanceof Element)) return;
      event.preventDefault();
      const { left, top } = target.getBoundingClientRect();
      open(id, left + INSIDE, top + INSIDE);
    },
    onContextMenu(event: MouseEvent) {
      release();
      const id = idAt(event.target);
      if (id === null) return;
      event.preventDefault();
      open(id, event.clientX, event.clientY);
    },
  };
}
