import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePointerDrag } from "../../ui/usePointerDrag.ts";
import styles from "./SketchPanel.module.css";

const WIDTHS = { min: 280, max: 620, start: 380 } as const;
const STEP = 20;

interface SketchPanelProps {
  readonly isOpen: boolean;
  readonly onOpen: (isOpen: boolean) => void;
  readonly children: ReactNode;
}

/** The panel at the right, with an upright tab that opens it and changes its width. */
export function SketchPanel({ isOpen, onOpen, children }: SketchPanelProps) {
  const id = useId();
  const [width, setWidth] = useState<number>(WIDTHS.start);
  const panel = useRef<HTMLDivElement>(null);
  const from = useRef({ x: 0, width: 0 });
  const set = (wanted: number) =>
    setWidth(Math.round(Math.min(WIDTHS.max, Math.max(WIDTHS.min, wanted))));
  const dragging = usePointerDrag({
    isForFingers: true,
    onStart() {
      // The window may leave it less than it wants.
      from.current = { x: 0, width: panel.current?.offsetWidth ?? 0 };
    },
    onMove({ clientX: x }) {
      if (from.current.x === 0) from.current = { ...from.current, x };
      if (!isOpen) onOpen(true);
      set(from.current.width + from.current.x - x);
    },
    onEnd() {},
  });
  const size: CSSProperties & Record<"--width", string> = { "--width": `${width}px` };
  return (
    <div data-open={isOpen} style={size} className={styles.panel}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        title={
          isOpen ? "Drag, or press the left and right arrow keys, to change the width" : undefined
        }
        className={styles.tab}
        onClick={() => onOpen(!isOpen)}
        onKeyDown={(event) => {
          const by = { ArrowLeft: STEP, ArrowRight: -STEP }[event.key];
          if (!isOpen || by === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
          event.preventDefault();
          set(width + by);
        }}
        {...dragging}
      >
        <span>SKETCH</span>
      </button>
      {isOpen && (
        <div ref={panel} id={id} className={styles.inside}>
          {children}
          <div className={styles.width}>
            <button
              type="button"
              aria-disabled={width <= WIDTHS.min}
              onClick={() => set(width - 2 * STEP)}
            >
              Narrower
            </button>
            <button
              type="button"
              aria-disabled={width >= WIDTHS.max}
              onClick={() => set(width + 2 * STEP)}
            >
              Wider
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
