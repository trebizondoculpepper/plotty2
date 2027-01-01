import { useContext, useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import { choose, NOTHING, present, step, takeOut } from "../state/selection.ts";
import { keysAreTaken, pressIsTaken } from "./keys.ts";
import { MadeSceneContext } from "./madeScene.ts";
import { TakenOutContext } from "./takenOut.ts";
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
  "[data-scene], [role=option], [role=button], a, button, input, select, textarea, [contenteditable]";

/** Whether a click there ends the selection. */
export const isEmptyPlace = (target: EventTarget) =>
  target instanceof Element && !target.closest(CONTROLS);

/**
 * Selecting scenes, the same in every view. A view puts `areaProps` on the part that holds the
 * scenes and `sceneProps(id)` on each scene, and says with `aria-selected` which are selected.
 * The selection goes when the view does. A view that shows a scene in several rows puts
 * `data-scene-row` on each row. The arrow keys and Shift then go by the row that they are used in.
 */
export function useSelection({ order, current, onCurrent, onOpen, onSelected }: SelectionOptions) {
  const [kept, setSelection] = useState(NOTHING);
  const made = useContext(MadeSceneContext);
  const [lastMade, setLastMade] = useState(made);
  if (made !== lastMade) {
    setLastMade(made);
    if (made) setSelection(choose(NOTHING, made.id, order));
  }
  const out = useContext(TakenOutContext);
  const [lastOut, setLastOut] = useState(out);
  if (out !== lastOut) {
    setLastOut(out);
    if (out) setSelection(takeOut(kept, out.id));
  }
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
    const row = orderAt(target, order);
    const isChosen = chosen.includes(from);
    if (event.altKey) {
      // Only the focus moves, so that scenes can be chosen that aren't side by side.
      const step = { ArrowDown: 1, ArrowUp: -1 }[key];
      if (step === undefined) return;
      event.preventDefault();
      const to = row[row.indexOf(from) + step];
      if (to !== undefined) focusScene(rowOf(target) ?? currentTarget, to);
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
      // A scene that is a button would be clicked by it.
      event.preventDefault();
      if (isChosen && chosen.length > 1) return;
      open(from);
      return;
    }
    const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if (direction !== 1 && direction !== -1) return;
    event.preventDefault();
    // A screen reader can take the focus to a scene that isn't selected.
    const isElsewhere = !isChosen && (chosen.length > 0 || from !== row[0]);
    const start = isElsewhere ? choose(NOTHING, from, row) : selection;
    // The last one, or where a range starts, can be in another row.
    const inRow = (id: string | null) => (id === null || row.includes(id) ? id : from);
    const here = { ...start, anchor: inRow(start.anchor), last: inRow(start.last) };
    const next = step(here, row, direction, event.shiftKey);
    if (next.last === null) return;
    setSelection(next);
    onCurrent(next.last);
    focusScene(rowOf(target) ?? currentTarget, next.last);
  }

  // The one scene that Tab reaches. The arrow keys go on from there.
  const entry = [selection.last, current].find((id) => id !== null && order.includes(id));

  return {
    selected: chosen,
    /** Makes a scene the only one that is selected. */
    select,
    open,
    /** Takes a scene out of the selection. */
    deselect: (id: string) => setSelection(takeOut(selection, id)),
    clear: () => setSelection(NOTHING),
    areaProps: {
      onKeyDown,
      onClick({ target }: MouseEvent) {
        if (isEmptyPlace(target)) setSelection(NOTHING);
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
        const row = orderAt(event.currentTarget, order);
        const within = selection.anchor !== null && row.includes(selection.anchor) ? row : order;
        setSelection(choose(selection, id, within, { toggle, range: !typing && event.shiftKey }));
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

/** The row that a scene is in, in a view that has several. */
function rowOf(scene: EventTarget): Element | null {
  return scene instanceof Element ? scene.closest("[data-scene-row]") : null;
}

/** The scenes of that row, or else all of them. */
function orderAt(scene: EventTarget, order: readonly string[]): readonly string[] {
  const row = rowOf(scene);
  if (!row) return order;
  return [...row.querySelectorAll<HTMLElement>("[data-scene]")].map(
    ({ dataset }) => dataset.scene ?? "",
  );
}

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
