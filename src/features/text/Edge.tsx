import { useRef } from "react";
import styles from "./Edge.module.css";
import { STEP, WIDTHS } from "./useContentsWidth.ts";

interface EdgeProps {
  /** What it is the edge of, such as "the contents". */
  readonly of: string;
  readonly width: number;
  readonly controls: string;
  readonly onWidth: (width: number) => void;
}

/** The edge of what is beside the text, which is dragged or moved with the arrow keys. */
export function Edge({ of, width, controls, onWidth }: EdgeProps) {
  const drag = useRef<{ readonly x: number; readonly width: number } | null>(null);
  return (
    // One that can have the focus is a control, although the linter doesn't know it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <hr
      aria-label={`Width of ${of}`}
      aria-orientation="vertical"
      aria-controls={controls}
      aria-valuenow={width}
      aria-valuemin={WIDTHS.min}
      aria-valuemax={WIDTHS.max}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={styles.edge}
      onKeyDown={(event) => {
        const by = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key];
        if (by === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        onWidth(width + by);
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, width };
      }}
      onPointerMove={(event) => {
        if (drag.current) onWidth(drag.current.width + event.clientX - drag.current.x);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    />
  );
}
