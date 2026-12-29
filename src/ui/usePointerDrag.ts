import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { keysAreTaken } from "./keys.ts";

/** A pointer that goes less far, in pixels, only clicks. */
const FAR = 4;

interface PointerDragOptions {
  /** Otherwise a finger scrolls the page, also from here. */
  readonly isForFingers: boolean;
  /** Only the way up and down counts. */
  readonly isUpright?: boolean;
  readonly onStart?: () => void;
  readonly onMove: (event: PointerEvent, down: number) => void;
  /** Once after moving. Escape, for one, ends it without a drop. */
  readonly onEnd: (isDropped: boolean) => void;
}

/** Dragging what isn't a scene, such as a part of a drawing. Gives what goes on that part. */
export function usePointerDrag(options: PointerDragOptions) {
  const { isForFingers, isUpright = false, onStart, onMove, onEnd } = options;
  const drag = useRef<{ x: number; y: number; isOn: boolean } | null>(null);
  const ending = useRef<AbortController | null>(null);
  const wasDragged = useRef(false);
  useEffect(() => () => ending.current?.abort(), []);

  function end(isDropped: boolean) {
    const wasOn = drag.current?.isOn;
    drag.current = null;
    ending.current?.abort();
    if (wasOn) onEnd(isDropped);
  }

  return {
    onPointerDown(event: PointerEvent<Element>) {
      wasDragged.current = false;
      if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
      if (event.pointerType === "touch" && !isForFingers) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY, isOn: false };
      onStart?.();
      ending.current = new AbortController();
      const { signal } = ending.current;
      // Not every browser lets the style of a part of a drawing keep the page from scrolling.
      event.currentTarget.addEventListener("touchmove", (moved) => moved.preventDefault(), {
        signal,
        passive: false,
      });
      window.addEventListener(
        "keydown",
        (pressed) => {
          if (pressed.key !== "Escape" || !drag.current?.isOn) return;
          // It would clear the selection as well.
          pressed.preventDefault();
          end(false);
        },
        { signal, capture: true },
      );
    },
    onPointerMove(event: PointerEvent) {
      const now = drag.current;
      if (!now) return;
      const [right, down] = [event.clientX - now.x, event.clientY - now.y];
      if (!now.isOn && Math.hypot(isUpright ? 0 : right, down) < FAR) return;
      // A long press has opened a menu.
      if (keysAreTaken(null)) return end(false);
      wasDragged.current = true;
      drag.current = { ...now, isOn: true };
      onMove(event, down);
    },
    onPointerUp: () => end(true),
    onLostPointerCapture({ target, currentTarget }: PointerEvent) {
      // What a finger touches has the capture at first, and loses it to the whole part.
      if (target === currentTarget) end(false);
    },
    onClickCapture(event: MouseEvent) {
      if (wasDragged.current) event.stopPropagation();
    },
  };
}
