import {
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  editTagLink,
  INTENSITY,
  linkTag,
  nearestIntensity,
  unlinkTags,
} from "../../model/tagLinks.ts";
import { attempt } from "../../state/attempt.ts";
import { choose, NOTHING, present } from "../../state/selection.ts";
import { keysAreTaken } from "../../ui/keys.ts";
import { GetInfoContext, getInfoItem } from "../../ui/getInfo.ts";
import { SceneMenu } from "../../ui/SceneMenu.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useMenuPress } from "../../ui/useMenuPress.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { useSaid } from "../../ui/useSaid.ts";

/** What tells a point from all others: the ids of its scene and its tag. */
export interface PointId {
  readonly scene: string;
  readonly tag: string;
}

interface PointActionsOptions extends Pick<ViewProps, "story" | "change" | "onCurrent" | "onOpen"> {
  /** All points that show, line by line. */
  readonly points: readonly PointId[];
}

// Ids have no spaces.
const keyOf = ({ scene, tag }: PointId) => `${scene} ${tag}`;

/** Selecting the points of the graph, and what can be done to them. */
export function usePointActions(options: PointActionsOptions) {
  const { story, change, points, onCurrent, onOpen } = options;
  const getInfo = useContext(GetInfoContext);
  const [kept, setSelection] = useState(NOTHING);
  const [said, setSaid] = useSaid();
  const [menu, setMenu] = useState<{ keys: readonly string[]; x: number; y: number } | null>(null);
  const afterMenu = useAfterClosing(menu !== null);
  const order = points.map(keyOf);
  const selection = present(kept, order);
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
    setSaid(`Untagged ${count(scenesOf(keys), "scene")}.`);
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
    onCurrent(key.split(" ")[0]);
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
      setMenu({ keys: isSelected ? chosen : [key], x, y });
    },
  );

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
    menu: menu && (
      <SceneMenu
        of="Point"
        x={menu.x}
        y={menu.y}
        items={{
          actions:
            menu.keys.length > 1
              ? [{ ...getInfoItem(false), run: () => {} }]
              : [
                  {
                    label: "Scene Inspector",
                    run() {
                      const [key] = menu.keys;
                      wanted.current = null;
                      afterMenu(() => {
                        // The Inspector gives the focus back to what has it when it opens.
                        elementOf(key)?.focus();
                        onOpen(key.split(" ")[0]);
                      });
                    },
                  },
                  {
                    ...getInfoItem(),
                    run() {
                      const [key] = menu.keys;
                      wanted.current = null;
                      afterMenu(() => {
                        elementOf(key)?.focus();
                        getInfo("scene", key.split(" ")[0]);
                      });
                    },
                  },
                ],
          remove: {
            label:
              menu.keys.length === 1 ? "Untag" : `Untag ${count(scenesOf(menu.keys), "scene")}`,
            run: () => untag(menu.keys),
          },
        }}
        onClose={() => setMenu(null)}
        focusAfter={() => {
          const key = wanted.current;
          wanted.current = null;
          return key === null ? null : elementOf(key);
        }}
      />
    ),
  };
}

/** Two points can be of the same scene. */
function scenesOf(keys: readonly string[]): number {
  return new Set(keys.map((key) => key.split(" ")[0])).size;
}

function elementOf(key: string): SVGElement | null {
  return document.querySelector<SVGElement>(`[data-key="${CSS.escape(key)}"]`);
}
