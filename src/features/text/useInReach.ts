import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import type { NoteChoice } from "../../state/inspectors.ts";

/** Between an open note and the edge of the window, in pixels. */
const GAP = 8;

/**
 * Keeps the page where it is when a note opens. The note stands where its button was, or beside its
 * passage, and only as much higher as it needs to be whole in the window. Otherwise it would jump up
 * when the one that was open closes, and take the page along. In a narrow window that one can have had
 * room above this scene, whose text stays all the same. Gives a function for the button that is about
 * to open the note.
 */
export function useInReach(
  list: RefObject<HTMLElement | null>,
  chosen: NoteChoice | null,
  isBeside: boolean,
  /** How much of the window is covered at its top, in pixels. */
  covered: number,
): (button: HTMLElement) => void {
  const buttonTop = useRef<number | null>(null);
  const sceneTop = useRef<number | null>(null);

  const hold = useEffectEvent((note: HTMLElement) => {
    const natural = note.getBoundingClientRect().top;
    note.dataset.held = "true";
    note.style.setProperty("--held", "0px");
    const { top, height } = note.getBoundingClientRect();
    // Below the text it takes the room of its button by itself.
    const wanted = (isBeside ? buttonTop.current : null) ?? natural;
    const lowest = window.innerHeight - GAP - height;
    const whole = Math.max(covered + GAP, Math.min(wanted, lowest));
    // One that is higher than the window begins above it, so that the field for its words shows.
    const field = note.querySelector("textarea")?.getBoundingClientRect().bottom ?? top;
    const goal = Math.min(whole, window.innerHeight - GAP - (field - top));
    note.style.setProperty("--held", `${goal - top}px`);
  });

  useLayoutEffect(() => {
    const note = openNote(list);
    const scene = sceneOf(list);
    if (chosen?.why === "margin" && scene && sceneTop.current !== null) {
      const by = scene.getBoundingClientRect().top - sceneTop.current;
      if (Math.abs(by) >= 1) window.scrollBy({ top: by, behavior: "instant" });
    }
    sceneTop.current = null;
    if (!note || !chosen || chosen.why === "passage") return undefined;
    // Below its paragraph the text makes room for it.
    if (!isBeside && chosen.why !== "margin") return undefined;
    hold(note);
    buttonTop.current = null;
    return () => {
      delete note.dataset.held;
      note.style.removeProperty("--held");
    };
  }, [list, chosen, isBeside]);

  useEffect(() => {
    if (!chosen || chosen.why === "passage") return;
    const note = openNote(list);
    const isHeld = note?.dataset.held !== undefined;
    if (chosen.why !== "highlight")
      note?.querySelector("textarea")?.focus({ preventScroll: isHeld });
    else if (!isHeld) note?.scrollIntoView({ block: "nearest" });
  }, [list, chosen]);

  return (button) => {
    buttonTop.current = button.getBoundingClientRect().top;
    sceneTop.current = sceneOf(list)?.getBoundingClientRect().top ?? null;
  };
}

function sceneOf(list: RefObject<HTMLElement | null>): Element | null {
  return list.current?.closest("[data-reads]") ?? null;
}

function openNote(list: RefObject<HTMLElement | null>): HTMLElement | null {
  return list.current?.querySelector<HTMLElement>("[data-chosen='true']") ?? null;
}
