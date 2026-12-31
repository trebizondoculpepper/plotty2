import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { inspectorId } from "../frame/tabIds.ts";
import type { Docked, Side } from "../state/inspectors.ts";
import type { Place } from "../storage/device.ts";
import type { Stand } from "./inspectorPlaces.ts";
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
  /** Its place among those that were opened for the same kind, from 0. */
  readonly slot: number;
  /** Where it floats, which can be the place of another kind than the one that it shows. */
  readonly stand: Stand;
  /** Others of its kind are open too, so its buttons have to say which one they are of. */
  readonly isOneOfSeveral: boolean;
  /** No other is open, of any kind. */
  readonly isAlone: boolean;
  /** It is only in another view, and out of sight. */
  readonly isElsewhere: boolean;
  /** Whether it shows in every view. */
  readonly isKept: boolean;
  readonly onKeep: () => void;
  /** It is about something. One that waits for a scene couldn’t stay without one. */
  readonly canFollow: boolean;
  /** Whether it goes to what is selected on the page. */
  readonly follows: boolean;
  readonly onFollow: () => void;
  /** Null for one that floats. */
  readonly dock: Dock | null;
  /** Only its title shows. */
  readonly isCollapsed: boolean;
  readonly onCollapse: () => void;
  /** How many others lie over it where it floats. */
  readonly above: number;
  /** None of those that show was used after it. */
  readonly isLastUsed: boolean;
  /** It got the focus, so it goes over the others, and shows when two docks become one. */
  readonly onUse: () => void;
  /** Puts one that floats into a dock. */
  readonly onDock: (side: Side) => void;
}

/** Where in a dock an Inspector is. */
interface Dock extends Docked {
  /** It shares the dock with others, and is the panel of a tab. */
  readonly isTab: boolean;
  /** How many more are in it. */
  readonly others: number;
  /** Moves it to the other side. Null in the dock at the bottom, which is the only one. */
  readonly onMove: (() => void) | null;
  /** Takes it out, so that it lies over the page. Null where the page has no room for that. */
  readonly onFloat: (() => void) | null;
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

/** How far the pointer goes with the title before an Inspector leaves its dock, in pixels. */
const OUT = 8;

/** Of Inspectors, above the parts of the page. A dock with the focus is at 19, and the other windows are at 20. */
const LAYERS = { lowest: 11, highest: 18 };

/** Calls back with how far the pointer went, until it is let go. */
function followPointer(
  { button, currentTarget, pointerId, clientX, clientY }: PointerEvent,
  by: (x: number, y: number) => void,
) {
  if (button !== 0 || !(currentTarget instanceof HTMLElement)) return;
  const stop = new AbortController();
  const { signal } = stop;
  currentTarget.setPointerCapture(pointerId);
  currentTarget.addEventListener(
    "pointermove",
    (event) => by(event.clientX - clientX, event.clientY - clientY),
    { signal },
  );
  currentTarget.addEventListener("lostpointercapture", () => stop.abort(), { signal });
}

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
  collapsing: ownCollapsing,
  inspector,
  footer,
}: FloatingWindowProps) {
  const area = useRef<HTMLElement>(null);
  const heading = useId();
  const collapsing = inspector
    ? { isCollapsed: inspector.isCollapsed, turn: inspector.onCollapse }
    : ownCollapsing;
  const isCollapsed = collapsing?.isCollapsed ?? false;
  const slot = inspector?.slot ?? 0;
  const stand = inspector?.stand ?? { name, start };
  const { place, move, resize } = useWindowPlace(
    slot === 0 ? stand.name : `${stand.name}-${slot + 1}`,
    besideFirst(stand.start, slot),
    limits,
  );
  const dock = inspector?.dock ?? null;
  const isBehind = dock?.isFront === false || inspector?.isElsewhere === true;
  const own = inspector?.isOneOfSeveral && about !== undefined ? `${label}: ${about}` : label;

  useEffect(() => {
    if (focusCount === 0) return;
    (area.current?.querySelector<HTMLElement>("[data-first]") ?? area.current)?.focus();
  }, [focusCount]);

  // Some buttons are only there where it floats, or only in a dock. The focus stays in this window.
  const focused = useRef<EventTarget | null>(null);
  const side = dock?.side;
  useLayoutEffect(() => {
    const had = focused.current;
    if (!(had instanceof Element) || had.isConnected) return;
    focused.current = null;
    if (document.activeElement !== document.body) return;
    (area.current?.querySelector<HTMLElement>("[data-collapses]") ?? area.current)?.focus();
  }, [side]);

  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || isBehind) return;
    // A dialog has the key for itself, also one that was opened from this window.
    if (event.target instanceof Element && event.target.closest("dialog")) return;
    const within = event.target instanceof Node && area.current?.contains(event.target);
    // Of several windows, the one with the focus closes.
    if (!within && event.target instanceof Element && event.target.closest("[data-window]")) return;
    // A field elsewhere on the page has its own use for the key.
    if (!within && keysAreTaken(event.target)) return;
    // What was put aside stays there.
    if (!within && inspector?.isCollapsed) return;
    // From the page, the Inspector that was opened last goes first, and then the other windows.
    const open = "[data-inspector]:not([hidden], [data-collapsed])";
    const last = [...document.querySelectorAll(open)].at(-1);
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
    onPointerDown: (event: PointerEvent) => followPointer(event, by),
    onKeyDown(event: KeyboardEvent) {
      const arrow = ARROWS[event.key];
      if (!arrow || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      by(...arrow);
    },
  });
  const { x, y, width, height } = place;
  const layer: (CSSProperties & Record<"--layer", string>) | undefined = inspector && {
    "--layer": String(Math.max(LAYERS.lowest, LAYERS.highest - inspector.above)),
  };

  /** The title takes an Inspector out of its dock, and from there on it goes with the pointer. */
  function dragOut(event: PointerEvent) {
    const from = area.current?.getBoundingClientRect();
    const float = dock?.onFloat;
    if (!float || isCollapsed || !from) return;
    // The window can be narrower than the dock, and stays below the pointer.
    const left = Math.max(from.left, event.clientX - width / 2);
    let isOut = false;
    followPointer(event, (right, down) => {
      if (!isOut && Math.hypot(right, down) < OUT) return;
      if (!isOut) float();
      isOut = true;
      move(left + right, from.top + down);
    });
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- it only notices the focus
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
      data-collapsed={(inspector && isCollapsed) || undefined}
      tabIndex={-1}
      onBlur={() => {
        focused.current = null;
      }}
      onFocus={({ target }) => {
        focused.current = target;
        if (inspector?.isLastUsed === false) inspector.onUse();
      }}
      className={styles.window}
      {...paint}
      style={
        dock
          ? paint?.style
          : {
              ...paint?.style,
              ...layer,
              left: x,
              top: y,
              width,
              height: isCollapsed ? undefined : height,
            }
      }
    >
      <div data-part="caption" className={styles.bar}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- "Float" does it with a click or a key */}
        <h2 id={heading} onPointerDown={dock ? dragOut : undefined}>
          {dock ? (
            <span
              className={styles.title}
              title={
                dock.onFloat && !isCollapsed
                  ? "Drag this out to let it float over the page"
                  : undefined
              }
            >
              {title}
            </span>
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
        {dock && isCollapsed && dock.others > 0 && (
          <small title="More in this dock">and {dock.others} more</small>
        )}
        {inspector && !isCollapsed && <DockButtons place={inspector} own={own} />}
        {inspector?.canFollow && !isCollapsed && (
          <button
            type="button"
            data-follows
            aria-label={`Follow selection: ${own}`}
            aria-pressed={inspector.follows}
            title="Follow selection"
            className={styles.pin}
            onClick={inspector.onFollow}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 2l10.5 5.2-4.6 1.4-2.2 4.6zM9 9l4 4.5" />
            </svg>
          </button>
        )}
        {inspector && !isCollapsed && (
          <button
            type="button"
            data-keeps
            aria-label={`Keep across tabs: ${own}`}
            aria-pressed={inspector.isKept}
            title="Keep across tabs"
            className={styles.pin}
            onClick={inspector.onKeep}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5 1.5h6M6 1.5v5l-2.5 3h9l-2.5-3v-5M8 9.5v5" />
            </svg>
          </button>
        )}
        {collapsing && (
          <button
            type="button"
            data-collapses={inspector && ""}
            aria-label={isCollapsed ? `Open ${own} again` : `Collapse ${own}`}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? "Open again" : "Collapse"}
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

interface DockButtonsProps {
  readonly place: InspectorPlace;
  /** What the names of the buttons say that they are of. */
  readonly own: string;
}

/**
 * Two buttons that move an Inspector between its docks and the page. What they do changes with where
 * it is, but they stay the same two, so that the focus stays on them.
 */
function DockButtons({ place: { dock, onDock }, own }: DockButtonsProps) {
  if (dock) {
    if (!dock.onMove || !dock.onFloat) return null;
    const other = dock.side === "left" ? "right" : "left";
    return (
      <>
        <button
          type="button"
          data-moves
          aria-label={`Move ${own} to the ${other}`}
          title={`Move to the ${other}`}
          onClick={dock.onMove}
        >
          <span aria-hidden="true">{other === "left" ? "←" : "→"}</span>
        </button>
        <button
          type="button"
          data-floats
          aria-label={`Float ${own}`}
          title="Float over the page"
          onClick={dock.onFloat}
        >
          <span aria-hidden="true">↗</span>
        </button>
      </>
    );
  }
  return (
    <>
      <button
        type="button"
        aria-label={`Dock ${own} at the left`}
        title="Dock at the left"
        onClick={() => onDock("left")}
      >
        <span aria-hidden="true">⇤</span>
      </button>
      <button
        type="button"
        aria-label={`Dock ${own} at the right`}
        title="Dock at the right"
        onClick={() => onDock("right")}
      >
        <span aria-hidden="true">⇥</span>
      </button>
    </>
  );
}
