import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { keysAreTaken } from "../../ui/keys.ts";
import { pulledTo } from "./layout.ts";

/** A pointer that goes less far, in pixels, only clicks. */
const FAR = 4;

interface PullOptions {
  readonly intensity: number;
  /** A finger scrolls the page instead. */
  readonly isForFingers: boolean;
  /** The intensity where the point is now, or null when it is let go without a change. */
  readonly onPull: (intensity: number | null) => void;
  readonly onSet: (intensity: number) => void;
}

/** Dragging a point of the graph up or down. Escape puts it back. */
export function usePull({ intensity, isForFingers, onPull, onSet }: PullOptions) {
  const pull = useRef<{ y: number; from: number; to: number; isOn: boolean } | null>(null);
  const ending = useRef<AbortController | null>(null);
  const wasPulled = useRef(false);
  useEffect(() => () => ending.current?.abort(), []);

  function end() {
    if (pull.current?.isOn) onPull(null);
    pull.current = null;
    ending.current?.abort();
  }

  return {
    onPointerDown(event: PointerEvent<SVGElement>) {
      wasPulled.current = false;
      if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
      if (event.pointerType === "touch" && !isForFingers) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      pull.current = { y: event.clientY, from: intensity, to: intensity, isOn: false };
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
          if (pressed.key !== "Escape" || !pull.current?.isOn) return;
          // It would clear the selection as well.
          pressed.preventDefault();
          end();
        },
        { signal, capture: true },
      );
    },
    onPointerMove({ clientY }: PointerEvent) {
      const now = pull.current;
      if (!now) return;
      const down = clientY - now.y;
      if (!now.isOn && Math.abs(down) < FAR) return;
      // A long press has opened the menu.
      if (keysAreTaken(null)) return end();
      wasPulled.current = true;
      const to = pulledTo(now.from, down);
      if (!now.isOn || to !== now.to) onPull(to);
      pull.current = { ...now, to, isOn: true };
    },
    onPointerUp() {
      const now = pull.current;
      end();
      if (now?.isOn && now.to !== now.from) onSet(now.to);
    },
    onLostPointerCapture({ target, currentTarget }: PointerEvent) {
      // What a finger touches has the capture at first, and loses it to the whole point.
      if (target === currentTarget) end();
    },
    onClickCapture(event: MouseEvent) {
      if (wasPulled.current) event.stopPropagation();
    },
  };
}
