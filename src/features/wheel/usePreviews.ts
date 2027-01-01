import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { Story } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { keysAreTaken } from "../../ui/keys.ts";
import { placeId } from "../../ui/sceneMoves.ts";
import type { Item } from "../../ui/SceneMenu.tsx";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { count } from "../../ui/words.ts";
import type { Point } from "./previewPlaces.ts";
import { useSaid } from "../../ui/useSaid.ts";

/** How long the pointer rests on a scene before its details show, in milliseconds. */
const REST = 300;
/** How long they stay after the pointer has left, so that it can go to them. */
const LEAVE = 250;

/** The element with the details that show for now, which describe the scene. */
export const previewId = (scene: string) => `details-${scene}`;

/** The details that show for now. Without a point, the keyboard is on the scene. */
export interface Shown {
  readonly scene: string;
  readonly at: Point | null;
}

/** Which scenes of a wheel show their details: the one that is pointed at, and those kept open. */
export function usePreviews(
  story: Story,
  selected: readonly string[],
  /** Whether the wheel has the scene now. What is kept open of another waits until it is back. */
  isDrawn: (id: string) => boolean = () => true,
) {
  const [shown, setShown] = useState<Shown | null>(null);
  const [kept, setKept] = useState<readonly string[]>([]);
  const [said, setSaid] = useSaid();
  const isThere = (id: string) => story.scenes.some((scene) => scene.id === id);
  const there = kept.filter(isThere);
  const pinned = there.filter(isDrawn);

  const pointer = useRef<{ over: string | null; at: Point }>({ over: null, at: { x: 0, y: 0 } });
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function later(wait: number, run: () => void) {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(run, wait);
  }
  /** Only what the pointer brought goes with it. */
  const leave = () => later(LEAVE, () => setShown((now) => (now?.at ? null : now)));

  function toggle(asked: readonly string[]) {
    const ids = asked.filter(isDrawn);
    const isOpen = ids.every((id) => pinned.includes(id));
    const [scene] = story.scenes.filter(({ id }) => id === ids[0]);
    const what = ids.length === 1 && scene ? sceneTitle(scene) : count(ids.length, "scene");
    setKept(isOpen ? there.filter((id) => !ids.includes(id)) : [...new Set([...there, ...ids])]);
    setSaid(isOpen ? `Details of ${what} are closed.` : `Details of ${what} stay open.`);
    clearTimeout(timer.current);
    setShown(null);
  }

  const onEscape = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || keysAreTaken(event.target)) return;
    clearTimeout(timer.current);
    setShown(null);
    if (pinned.length > 0) setSaid("Details are closed.");
    setKept(there.filter((id) => !isDrawn(id)));
  });
  useEffect(() => {
    const listen = (event: globalThis.KeyboardEvent) => onEscape(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  return {
    shown:
      shown && isThere(shown.scene) && isDrawn(shown.scene) && !pinned.includes(shown.scene)
        ? shown
        : null,
    /** For the scene itself. */
    describedBy: (id: string) =>
      shown?.scene === id && !pinned.includes(id) ? `${placeId(id)} ${previewId(id)}` : placeId(id),
    pinned,
    said,
    /** From the button on the details, which goes with them. */
    close: (id: string) => {
      sceneOnPage(id)?.focus();
      toggle([id]);
    },
    menuItem: (id: string): Item => ({
      label: pinned.includes(id) ? "Hide details" : "Show details",
      run: () => toggle([id]),
    }),
    /** For what is around the scenes and their details. */
    areaProps: {
      onPointerOver({ target, pointerType, buttons }: PointerEvent) {
        if (pointerType === "touch" || !(target instanceof Element)) return;
        if (target.closest("[data-details]")) {
          clearTimeout(timer.current);
          pointer.current.over = null;
          return;
        }
        const over = target.closest<HTMLElement>("[data-scene]")?.dataset.scene ?? null;
        if (over === pointer.current.over) return;
        pointer.current.over = over;
        if (over === null) leave();
        else if (buttons === 0) {
          // Back from its details, or from its grip, they stay where they are.
          later(REST, () =>
            setShown((now) =>
              now?.at && now.scene === over ? now : { scene: over, at: pointer.current.at },
            ),
          );
        }
      },
      onPointerMove({ clientX: x, clientY: y }: PointerEvent) {
        pointer.current.at = { x, y };
      },
      onPointerLeave() {
        pointer.current.over = null;
        leave();
      },
      // Whoever clicks or drags wants to see the wheel.
      onPointerDown({ target }: PointerEvent) {
        if (target instanceof Element && target.closest("[data-details]")) return;
        clearTimeout(timer.current);
        setShown(null);
      },
      onFocus({ target }: FocusEvent) {
        if (!isScene(target) || !target.matches(":focus-visible")) return;
        clearTimeout(timer.current);
        setShown({ scene: target.dataset.scene ?? "", at: null });
      },
      onBlur() {
        setShown((now) => (now?.at ? now : null));
      },
      onKeyDown(event: KeyboardEvent) {
        const { target, key, metaKey, ctrlKey, altKey, shiftKey } = event;
        if (key !== " " || metaKey || ctrlKey || altKey || shiftKey || !isScene(target)) return;
        // Otherwise the page scrolls.
        event.preventDefault();
        toggle(selected.length > 0 ? selected : [target.dataset.scene ?? ""]);
      },
    },
  };
}

export type Previews = ReturnType<typeof usePreviews>;

function isScene(target: EventTarget): target is HTMLElement | SVGElement {
  return (
    (target instanceof HTMLElement || target instanceof SVGElement) &&
    target.dataset.scene !== undefined
  );
}
