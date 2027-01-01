import {
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  editTagLink,
  INTENSITY,
  linkTag,
  nearestIntensity,
  unlinkTags,
} from "../../model/tagLinks.ts";
import { attempt } from "../../state/attempt.ts";
import { choose, NOTHING, present, type Selection } from "../../state/selection.ts";
import { keysAreTaken } from "../../ui/keys.ts";
import { BarContext } from "../../ui/barContext.ts";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useMenuPress } from "../../ui/useMenuPress.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { PointMenu } from "./PointMenu.tsx";
import { sceneOf, scenesOf } from "./pointKeys.ts";
import { useSaid } from "../../ui/useSaid.ts";

/** What tells a point from all others: the ids of its scene and its tag. */
export interface PointId {
  readonly scene: string;
  readonly tag: string;
}

interface PointActionsOptions extends Pick<ViewProps, "story" | "change" | "onCurrent" | "onOpen"> {
  /** All points that show, line by line. */
  readonly points: readonly PointId[];
  /** The points that are selected. */
  readonly selection: Selection;
  readonly onSelection: (selection: Selection) => void;
}

// Ids have no spaces.
const keyOf = ({ scene, tag }: PointId) => `${scene} ${tag}`;

/** Selecting the points of the graph, and what can be done to them. */
export function usePointActions(options: PointActionsOptions) {
  const { story, change, points, onCurrent, onOpen, onSelection: setSelection } = options;
  const bar = useContext(BarContext);
  const menuButton = useRef<HTMLButtonElement>(null);
  const isFromButton = useRef(false);
  const [said, setSaid] = useSaid();
  const [menu, setMenu] = useState<{ keys: readonly string[]; x: number; y: number } | null>(null);
  const afterMenu = useAfterClosing(menu !== null);
  const order = points.map(keyOf);
  const selection = present(options.selection, order);
  const { chosen } = selection;

  // The point that gets the focus once what had it is gone.
  const wanted = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (document.activeElement !== document.body || wanted.current === null) return;
    elementOf(wanted.current)?.focus();
    // While a menu closes, the page can't have the focus yet, and the menu gives it later.
    if (document.activeElement !== document.body) wanted.current = null;
  }, [story]);

  function untag(keys: readonly string[]) {
    const gone = points.filter((point) => keys.includes(keyOf(point)));
    const isLeft = (key: string) => !keys.includes(key);
    const last = order.findLastIndex((key) => !isLeft(key));
    const next = order.slice(last + 1).find(isLeft) ?? order.slice(0, last).findLast(isLeft);
    if (!attempt(story, change, (now) => unlinkTags(now, gone)).ok) return;
    wanted.current = next ?? null;
    // The button can't do anything then.
    isFromButton.current = false;
    setSaid(`Untagged ${count(scenesOf(keys).length, "scene")}.`);
  }

  function set({ scene, tag }: PointId, intensity: number) {
    const edit = attempt(story, change, (now) => editTagLink(now, scene, tag, { intensity }));
    if (edit.ok) setSaid(`Intensity ${edit.thing.intensity}`);
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { key, altKey, shiftKey, metaKey, ctrlKey } = event;
    if (event.defaultPrevented || keysAreTaken(event.target)) return;
    if (key === "Escape") setSelection(NOTHING);
    if (key !== "Delete" && key !== "Backspace") return;
    if (altKey || shiftKey || metaKey || ctrlKey || chosen.length === 0) return;
    event.preventDefault();
    untag(chosen);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  function select(key: string, toggle = false) {
    setSelection(choose(selection, key, order, { toggle }));
    onCurrent(sceneOf(key));
  }

  const pressing = useMenuPress(
    (target) =>
      target instanceof Element
        ? (target.closest<SVGElement>("[data-key]")?.dataset.key ?? null)
        : null,
    (key, x, y) => {
      const isSelected = chosen.includes(key);
      if (!isSelected) select(key);
      wanted.current = key;
      isFromButton.current = false;
      setMenu({ keys: isSelected ? chosen : [key], x, y });
    },
  );

  function openFromButton() {
    if (chosen.length === 0) {
      setSaid("Select a point first.");
      return;
    }
    const { left, bottom } = menuButton.current?.getBoundingClientRect() ?? { left: 0, bottom: 0 };
    isFromButton.current = true;
    [wanted.current] = chosen;
    setMenu({ keys: chosen, x: left, y: bottom });
  }

  return {
    set,
    /** One step up or down, for the keys. */
    step: (point: PointId, from: number, direction: 1 | -1) => {
      const to = nearestIntensity(from + direction * INTENSITY.step);
      if (to !== from) set(point, to);
    },
    /** Links a tag to a scene where its line only passes. */
    link: ({ scene, tag }: PointId, intensity: number) => {
      const edit = attempt(story, change, (now) => linkTag(now, scene, tag, { intensity }));
      if (!edit.ok) return;
      wanted.current = keyOf({ scene, tag });
      select(wanted.current);
      setSaid(`Tagged, intensity ${intensity}`);
    },
    isSelected: (point: PointId) => chosen.includes(keyOf(point)),
    hasSelected: (tag: string) => chosen.some((key) => key.endsWith(` ${tag}`)),
    select: (point: PointId, toggle: boolean) => select(keyOf(point), toggle),
    areaProps: {
      ...pressing,
      onClick({ target }: MouseEvent) {
        if (target instanceof Element && !target.closest("[role=button], [data-faded]"))
          setSelection(NOTHING);
      },
    },
    pointProps: (point: PointId) => ({
      "data-key": keyOf(point),
      "aria-pressed": chosen.includes(keyOf(point)),
      onClick: ({ metaKey, ctrlKey, shiftKey }: MouseEvent) =>
        select(keyOf(point), metaKey || ctrlKey || shiftKey),
      onDoubleClick: () => {
        select(keyOf(point));
        onOpen(point.scene);
      },
    }),
    said,
    menuButton:
      bar &&
      createPortal(
        <button
          ref={menuButton}
          type="button"
          aria-haspopup="menu"
          aria-expanded={menu !== null}
          aria-disabled={chosen.length === 0}
          onClick={openFromButton}
        >
          Scene actions
        </button>,
        bar,
      ),
    menu: menu && (
      <PointMenu
        {...menu}
        later={{
          after(run) {
            const [key] = menu.keys;
            wanted.current = null;
            afterMenu(() => {
              // What opens gives the focus back to what has it then.
              elementOf(key)?.focus();
              run();
            });
          },
        }}
        onUntag={() => untag(menu.keys)}
        onClose={() => setMenu(null)}
        focusAfter={() => {
          const key = wanted.current;
          wanted.current = null;
          if (key === null) return null;
          return isFromButton.current ? menuButton.current : elementOf(key);
        }}
      />
    ),
  };
}

function elementOf(key: string): SVGElement | null {
  return document.querySelector<SVGElement>(`[data-key="${CSS.escape(key)}"]`);
}
