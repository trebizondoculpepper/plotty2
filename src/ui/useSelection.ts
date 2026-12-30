import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import { choose, NOTHING, present, step } from "../state/selection.ts";
import { keysAreTaken, pressIsTaken } from "./keys.ts";
import { useTellSelected } from "./useTellSelected.ts";

interface SelectionOptions {
  /** The scenes that the view shows, in the order in which it shows them. */
  readonly order: readonly string[];
  /** The scene that was last clicked, in any view. */
  readonly current: string | null;
  readonly onCurrent: (id: string) => void;
  readonly onOpen: (id: string) => void;
  readonly onSelected: (ids: readonly string[]) => void;
}

const CONTROLS =
  "[data-scene], [role=button], a, button, input, select, textarea, [contenteditable]";

/**
 * Selecting scenes, the same in every view. A view puts `areaProps` on the part that holds the
 * scenes and `sceneProps(id)` on each scene, and says with `aria-selected` which are selected.
 * The selection goes when the view does.
 */
export function useSelection({ order, current, onCurrent, onOpen, onSelected }: SelectionOptions) {
  const [kept, setSelection] = useState(NOTHING);
  const selection = present(kept, order);
  const { chosen } = selection;
  useTellSelected(chosen, onSelected);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      // Whatever else closes with Escape does so first, and says so.
      if (event.key !== "Escape" || event.defaultPrevented || keysAreTaken(event.target)) return;
      setSelection(NOTHING);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function select(id: string) {
    setSelection(choose(selection, id, order));
    onCurrent(id);
  }

  function open(id: string) {
    select(id);
    onOpen(id);
  }

  function onKeyDown(event: KeyboardEvent) {
    const { target, currentTarget, key } = event;
    // Not from a field or a button inside a scene.
    if (!isOnPage(target) || target.dataset.scene === undefined) return;
    const from = target.dataset.scene;
    const isChosen = chosen.includes(from);
    if (event.altKey) {
      // Only the focus moves, so that scenes can be chosen that aren't side by side.
      const step = { ArrowDown: 1, ArrowUp: -1 }[key];
      if (step === undefined) return;
      event.preventDefault();
      const to = order[order.indexOf(from) + step];
      if (to !== undefined) focusScene(currentTarget, to);
      return;
    }
    // The same as a click with that key.
    if (event.metaKey || event.ctrlKey) {
      if (key !== "Enter") return;
      event.preventDefault();
      setSelection(choose(selection, from, order, { toggle: true }));
      onCurrent(from);
      return;
    }
    if (key === "Enter") {
      if (isChosen && chosen.length > 1) return;
      event.preventDefault();
      open(from);
      return;
    }
    const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if (direction !== 1 && direction !== -1) return;
    event.preventDefault();
    // A screen reader can take the focus to a scene that isn't selected.
    const isElsewhere = !isChosen && (chosen.length > 0 || from !== order[0]);
    const start = isElsewhere ? choose(NOTHING, from, order) : selection;
    const next = step(start, order, direction, event.shiftKey);
    if (next.last === null) return;
    setSelection(next);
    onCurrent(next.last);
    focusScene(currentTarget, next.last);
  }

  // The one scene that Tab reaches. The arrow keys go on from there.
  const entry = [selection.last, current].find((id) => id !== null && order.includes(id));

  return {
    selected: chosen,
    /** Makes a scene the only one that is selected. */
    select,
    open,
    areaProps: {
      onKeyDown,
      onClick({ target }: MouseEvent) {
        if (target instanceof Element && !target.closest(CONTROLS)) setSelection(NOTHING);
      },
    },
    sceneProps: (id: string) => ({
      "data-scene": id,
      tabIndex: id === (entry ?? order[0]) ? 0 : -1,
      onMouseDown(event: MouseEvent<HTMLElement | SVGElement>) {
        // Shift would mark the text in between, and any press on a title would begin to write in it.
        const isTitle = keysAreTaken(event.target);
        const selects = event.shiftKey || (isTitle && (event.metaKey || event.ctrlKey));
        if (!selects || pressIsTaken(event.target)) return;
        event.preventDefault();
        event.currentTarget.focus();
      },
      onClick(event: MouseEvent) {
        const typing = pressIsTaken(event.target);
        const toggle = !typing && (event.metaKey || event.ctrlKey);
        setSelection(choose(selection, id, order, { toggle, range: !typing && event.shiftKey }));
        onCurrent(id);
      },
      onDoubleClick(event: MouseEvent) {
        if (keysAreTaken(event.target)) return;
        select(id);
        onOpen(id);
      },
    }),
  };
}

export type Selecting = ReturnType<typeof useSelection>;

function focusScene(area: Element, id: string) {
  const scene = area.querySelector(`[data-scene="${CSS.escape(id)}"]`);
  if (!isOnPage(scene)) return;
  scene.focus();
  // The browser counts what lies under the bar at the top as in sight.
  const bar = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  const { top } = scene.getBoundingClientRect();
  if (top < bar) window.scrollBy({ top: top - bar, behavior: "instant" });
}

/** A scene can be a row of a table as well as a part of a drawing. */
function isOnPage(target: EventTarget | null): target is HTMLElement | SVGElement {
  return target instanceof HTMLElement || target instanceof SVGElement;
}
