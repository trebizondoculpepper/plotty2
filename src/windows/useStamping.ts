import { useEffect, useEffectEvent, useRef, useState } from "react";
import { clickStamp, removeStamp } from "../model/stampLinks.ts";
import { newStamp, STAMP_LOOKS, STAMPS, stampName, type StampKind } from "../model/stamps.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { useSwitch } from "../state/useSwitch.ts";
import type { ViewProps } from "../view.ts";
import { useSaid } from "../ui/useSaid.ts";
import { count } from "../ui/words.ts";

const SCENE = "[data-scene], [data-reads]";
/** What has a use of its own on a scene. */
const CONTROLS = "a, button, input, select, [contenteditable], [role=button]";
/** How far a mouse may move in a click, in pixels. More is a drag. */
const STILL = 8;
/** Scenes in these aren't part of a view. */
const OVER_THE_VIEW = "dialog, [data-window]";

/**
 * The stamps, in whichever view shows the scenes. While one is picked, it takes the clicks on
 * scenes before the view gets them, so that no view needs to know of it.
 */
export function useStamping({
  story,
  change,
  turns,
  focusElsewhere,
}: Pick<ViewProps, "story" | "change"> & {
  readonly turns: number;
  /** Takes the focus when the button that opens the window isn't there. */
  readonly focusElsewhere: () => void;
}) {
  const [isOpen, turn] = useSwitch("stamps-open", false);
  const [kind, setKind] = useState<StampKind | null>(null);
  const [words, setWords] = useState("");
  const [dimmedBy, setDimmedBy] = useState<StampKind | null>(null);
  const [said, setSaid] = useSaid(turns);
  const [focusCount, setFocusCount] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  const pressed = useRef({ x: 0, y: 0 });
  // Only with its window, which says what a click does.
  const picked = isOpen ? kind : null;

  function stamp(which: StampKind, ids: readonly string[]) {
    const mark = newStamp(which, words);
    const edit = attempt(story, change, (now) => clickStamp(now, ids, mark));
    const scene = story.scenes.find(({ id }) => id === ids[0]);
    if (!edit.ok || !scene) return;
    const name = which === "words" ? stampName(mark) : STAMP_LOOKS[which].name;
    const what = ids.length === 1 ? sceneTitle(scene) : count(ids.length, "scene");
    setSaid(`“${name}” ${edit.thing === "put" ? "put on" : "taken off"} ${what}.`);
  }

  const onEvent = useEffectEvent((event: Event) => {
    const { target, type } = event;
    if (!(target instanceof Element) || target.closest(OVER_THE_VIEW)) return;
    if (picked === null) {
      const mark = type === "dblclick" ? target.closest("[data-stamp]") : null;
      const id = mark?.closest("[data-stamps-of]")?.getAttribute("data-stamps-of");
      const which = STAMPS.find((each) => each === mark?.getAttribute("data-stamp"));
      if (!id || !which) return;
      stop(event);
      attempt(story, change, (now) => removeStamp(now, [id], which));
      return;
    }
    const scene = target.closest(SCENE);
    const id = scene?.getAttribute("data-scene") ?? scene?.getAttribute("data-reads");
    if (!scene || !id) return;
    if (event instanceof KeyboardEvent) {
      if (target !== scene || (event.key !== "Enter" && event.key !== " ")) return;
      stop(event);
      // A key that is held down doesn't stamp again and again.
      if (!event.repeat) stamp(picked, [id]);
      return;
    }
    const control = target.closest(CONTROLS);
    if (control && control !== scene && scene.contains(control)) return;
    // Only the left button. The menu of a scene is still there.
    if (event instanceof MouseEvent) {
      const { button: which, clientX: x, clientY: y, detail } = event;
      if (which !== 0) return;
      if (type === "mousedown") pressed.current = { x, y };
      // Without a detail it doesn't come from a pointer.
      const isDrag = Math.hypot(x - pressed.current.x, y - pressed.current.y) > STILL;
      if (detail > 0 && isDrag) return;
    }
    stop(event);
    if (type === "click") stamp(picked, [id]);
  });
  useEffect(() => {
    const listen = (event: Event) => onEvent(event);
    // Without "mousedown" the scene gets no focus, which would make it the current one.
    const types = ["mousedown", "click", "dblclick", "keydown"];
    for (const type of types) window.addEventListener(type, listen, true);
    return () => {
      for (const type of types) window.removeEventListener(type, listen, true);
    };
  }, []);

  function close() {
    setKind(null);
    setSaid("");
    if (button.current) button.current.focus();
    else focusElsewhere();
    turn();
  }

  return {
    isOpen,
    picked,
    words,
    setWords,
    dimmedBy,
    setDimmedBy,
    said,
    focusCount,
    /** Of the button that opens the window. */
    button,
    /** Puts a stamp on several scenes at once, or takes it off. None is picked afterwards. */
    stampAll: (which: StampKind, ids: readonly string[]) => {
      setKind(null);
      stamp(which, ids);
    },
    pick: (next: StampKind | null) => {
      setKind(next);
      setSaid("");
    },
    /** Opens the window, or goes to it when it is open. */
    open: () => {
      if (!isOpen) turn();
      setFocusCount((count) => count + 1);
    },
    close,
  };
}

export type Stamping = ReturnType<typeof useStamping>;

function stop(event: Event) {
  event.preventDefault();
  event.stopPropagation();
}
