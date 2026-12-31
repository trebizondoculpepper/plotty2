import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { inspectorId } from "../frame/tabIds.ts";
import type { Docked } from "../state/inspectors.ts";
import type { Place } from "../storage/device.ts";
import { useWindowPlace } from "../state/useWindowPlace.ts";
import type { WindowLimits } from "../state/windowPlace.ts";
import { keysAreTaken } from "../ui/keys.ts";
import type { Paint } from "../ui/paint.ts";
import { PartOfContext } from "../ui/partName.ts";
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
  /** What an Inspector has, since several can be open. */
  readonly inspector?: InspectorPlace;
  /** What stays in sight at its end. */
  readonly footer?: ReactNode;
}

/** Which of the open Inspectors a window is. */
export interface InspectorPlace {
  readonly key: number;
  /** The id of what it is about. */
  readonly id: string | null;
  /** Its place among those of its kind, from 0. */
  readonly slot: number;
  /** Others of its kind are open too, so its buttons have to say which one they are of. */
  readonly isOneOfSeveral: boolean;
  /** No other is open, of any kind. */
  readonly isAlone: boolean;
  /** Null for one that floats. */
  readonly dock: Dock | null;
}

/** Where in a dock an Inspector is. */
interface Dock extends Docked {
  /** It shares the dock with others, and is the panel of a tab. */
  readonly isTab: boolean;
  /** Moves it to the other side. */
  readonly onMove: () => void;
}

/** Beside the first of its kind if there is room, and else a little below and to the right. */
function besideFirst(start: Place, slot: number): Place {
  const x = start.x + slot * (start.width + 16);
  if (x >= 0 && x + start.width <= window.innerWidth) return { ...start, x };
  return { ...start, x: start.x + slot * 32, y: start.y + slot * 32 };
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
  inspector,
  footer,
}: FloatingWindowProps) {
  const area = useRef<HTMLElement>(null);
  const heading = useId();
  const isCollapsed = collapsing?.isCollapsed ?? false;
  const slot = inspector?.slot ?? 0;
  const { place, move, resize } = useWindowPlace(
    slot === 0 ? name : `${name}-${slot + 1}`,
    besideFirst(start, slot),
    limits,
  );
  const dock = inspector?.dock ?? null;
  const isBehind = dock?.isFront === false;
  const own = inspector?.isOneOfSeveral && about !== undefined ? `${label}: ${about}` : label;

  useEffect(() => {
    if (focusCount === 0) return;
    (area.current?.querySelector<HTMLElement>("[data-first]") ?? area.current)?.focus();
  }, [focusCount]);

  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || isBehind) return;
    // A dialog has the key for itself, also one that was opened from this window.
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    const within = event.target instanceof Node && area.current?.contains(event.target);
    // Of several windows, the one with the focus closes.
    if (!within && event.target instanceof Element && event.target.closest("[data-window]")) return;
    // A field elsewhere on the page has its own use for the key.
    if (!within && keysAreTaken(event.target)) return;
    // From the page, the Inspector that was opened last goes first, and then the other windows.
    const last = [...document.querySelectorAll("[data-inspector]:not([hidden])")].at(-1);
    if (!within && last && last !== area.current) return;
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
      id={inspector && inspectorId(inspector.key)}
      role={dock?.isTab ? "tabpanel" : undefined}
      hidden={isBehind}
      aria-label={about === undefined ? label : `${label}: ${about}`}
      aria-describedby={about === undefined ? heading : undefined}
      data-window={name}
      data-inspector={inspector?.key}
      data-object={inspector?.id ?? undefined}
      data-dock={dock?.side}
      tabIndex={-1}
      className={styles.window}
      {...paint}
      style={
        dock
          ? paint?.style
          : { ...paint?.style, left: x, top: y, width, height: isCollapsed ? undefined : height }
      }
    >
      <div data-part="caption" className={styles.bar}>
        <h2 id={heading}>
          {dock ? (
            <span className={styles.title}>{title}</span>
          ) : (
            <button
              type="button"
              className={styles.title}
              title="Drag this, or press the arrow keys, to move the window"
              {...handle((right, down) => move(x + right, y + down))}
            >
              {title}
            </button>
          )}
        </h2>
        {dock && (
          <button
            type="button"
            data-moves
            aria-label={`Move ${own} to the ${dock.side === "left" ? "right" : "left"}`}
            title={`Move to the ${dock.side === "left" ? "right" : "left"}`}
            onClick={dock.onMove}
          >
            <span aria-hidden="true">{dock.side === "left" ? "→" : "←"}</span>
          </button>
        )}
        {collapsing && (
          <button
            type="button"
            aria-label={isCollapsed ? `Open ${own} again` : `Collapse ${own}`}
            aria-expanded={!isCollapsed}
            onClick={collapsing.turn}
          >
            {isCollapsed ? "+" : "–"}
          </button>
        )}
        <button type="button" aria-label={`Close ${own}`} onClick={onClose}>
          ×
        </button>
      </div>
      {/* It stays, so that opening it again shows what was there. */}
      <div data-part="content" className={styles.content} hidden={isCollapsed}>
        <PartOfContext value={inspector?.isAlone === false ? (about ?? null) : null}>
          {children}
        </PartOfContext>
      </div>
      {footer !== undefined && !isCollapsed && (
        <div data-part="buttons" className={styles.footer}>
          {footer}
        </div>
      )}
      {!isCollapsed && !dock && (
        <button
          type="button"
          className={styles.corner}
          aria-label={`Size of ${own}`}
          title="Drag this, or press the arrow keys, to change the size"
          {...handle((right, down) => resize(width + right, height + down))}
        />
      )}
    </section>
  );
}
