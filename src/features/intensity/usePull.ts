import { useRef } from "react";
import { usePointerDrag } from "../../ui/usePointerDrag.ts";
import { pulledTo } from "./layout.ts";

interface PullOptions {
  readonly intensity: number;
  /** A finger scrolls the page instead. */
  readonly isForFingers: boolean;
  /** The intensity where the point is now, or null when it is let go. */
  readonly onPull: (intensity: number | null) => void;
  readonly onSet: (intensity: number) => void;
}

/** Dragging a point of the graph up or down. Escape puts it back. */
export function usePull({ intensity, isForFingers, onPull, onSet }: PullOptions) {
  // While it is dragged, the point already has the intensity where it is.
  const pull = useRef({ from: intensity, to: intensity });
  return usePointerDrag({
    isForFingers,
    isUpright: true,
    onStart() {
      pull.current = { from: intensity, to: intensity };
    },
    onMove(_, down) {
      const { from, to } = pull.current;
      const now = pulledTo(from, down);
      if (now === to) return;
      pull.current = { from, to: now };
      onPull(now);
    },
    onEnd(isDropped) {
      const { from, to } = pull.current;
      onPull(null);
      if (isDropped && to !== from) onSet(to);
    },
  });
}
