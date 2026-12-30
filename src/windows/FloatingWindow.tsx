import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { Place } from "../storage/device.ts";
import { useWindowPlace } from "../state/useWindowPlace.ts";
import type { WindowLimits } from "../state/windowPlace.ts";
import { keysAreTaken } from "../ui/keys.ts";
import type { Paint } from "../ui/paint.ts";
import styles from "./FloatingWindow.module.css";

interface FloatingWindowProps {
  /** What the window is, for a screen reader, whatever its title says. */
  readonly label: string;
  readonly title: string;
  /** What it is open for, which belongs to its name then. */
  readonly about?: string;
  /** The name under which this device remembers its place. */
  readonly name: string;
  readonly start: Place;
  readonly limits: WindowLimits;
  /** Each time this grows, the focus goes to what has `data-first` in the window. */
  readonly focusCount: number;
  readonly onClose: () => void;
  /** What Escape does, where it isn't to close the window. */
  readonly onEscape?: () => void;
  readonly children: ReactNode;
  /** The colour of what the window is about. */
  readonly paint?: Paint;
  /** For a window that can be reduced to its title. */
  readonly collapsing?: { readonly isCollapsed: boolean; readonly turn: () => void };
}

/** How far an arrow key moves or stretches a window, in pixels. */
const STEP = 20;

const ARROWS: Readonly<Record<string, readonly [number, number] | undefined>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** A window over the page. What is behind it can still be used. */
export function FloatingWindow({
  label,
  title,
  about,
  name,
  start,
  limits,
  focusCount,
  onClose,
  onEscape: escape = onClose,
  children,
  paint,
  collapsing,
}: FloatingWindowProps) {
  const area = useRef<HTMLElement>(null);
  const heading = useId();
  const isCollapsed = collapsing?.isCollapsed ?? false;
  const { place, move, resize } = useWindowPlace(name, start, limits);

  useEffect(() => {
    if (focusCount === 0) return;
    (area.current?.querySelector<HTMLElement>("[data-first]") ?? area.current)?.focus();
  }, [focusCount]);

  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
    const within = event.target instanceof Node && area.current?.contains(event.target);
    // Of several windows, the one with the focus closes.
    if (!within && event.target instanceof Element && event.target.closest("[data-window]")) return;
    // A field elsewhere on the page has its own use for the key.
    if (!within && keysAreTaken(event.target)) return;
    event.preventDefault();
    escape();
  });
  useEffect(() => {
    // Parts of the page come first, and the selection, which listens on the window, comes after.
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);

  /** Follows the pointer from where it went down, and turns arrow keys into steps. */
  const handle = (by: (x: number, y: number) => void) => ({
    onPointerDown({ button, currentTarget, pointerId, clientX, clientY }: PointerEvent) {
      if (button !== 0) return;
      const follow = (event: globalThis.PointerEvent) =>
        by(event.clientX - clientX, event.clientY - clientY);
      const stop = new AbortController();
      const { signal } = stop;
      currentTarget.setPointerCapture(pointerId);
      const target = currentTarget;
      if (!(target instanceof HTMLElement)) return;
      target.addEventListener("pointermove", follow, { signal });
      target.addEventListener("lostpointercapture", () => stop.abort(), { signal });
    },
    onKeyDown(event: KeyboardEvent) {
      const arrow = ARROWS[event.key];
      if (!arrow || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      by(...arrow);
    },
  });
  const { x, y, width, height } = place;

  return (
    <section
      ref={area}
      aria-label={about === undefined ? label : `${label}: ${about}`}
      aria-describedby={about === undefined ? heading : undefined}
      data-window={name}
      tabIndex={-1}
      className={styles.window}
      {...paint}
      style={{ ...paint?.style, left: x, top: y, width, height: isCollapsed ? undefined : height }}
    >
      <header data-part="caption" className={styles.bar}>
        <h2 id={heading}>
          <button
            type="button"
            className={styles.title}
            title="Drag this, or press the arrow keys, to move the window"
            {...handle((right, down) => move(x + right, y + down))}
          >
            {title}
          </button>
        </h2>
        {collapsing && (
          <button
            type="button"
            aria-label={isCollapsed ? `Open ${label} again` : `Collapse ${label}`}
            aria-expanded={!isCollapsed}
            onClick={collapsing.turn}
          >
            {isCollapsed ? "+" : "–"}
          </button>
        )}
        <button type="button" aria-label={`Close ${label}`} onClick={onClose}>
          ×
        </button>
      </header>
      {/* It stays, so that opening it again shows what was there. */}
      <div data-part="content" className={styles.content} hidden={isCollapsed}>
        {children}
      </div>
      {!isCollapsed && (
        <button
          type="button"
          className={styles.corner}
          aria-label={`Size of ${label}`}
          title="Drag this, or press the arrow keys, to change the size"
          {...handle((right, down) => resize(width + right, height + down))}
        />
      )}
    </section>
  );
}
