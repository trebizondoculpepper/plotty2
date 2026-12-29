import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { addSceneAt, moveScenes, stepScenes } from "../model/sceneOrder.ts";
import { deleteScenes, type Scene, type Story, type StoryEdit } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { keysAreTaken } from "./keys.ts";
import styles from "./SceneActions.module.css";
import { SceneMenu, type Item, type MenuItems } from "./SceneMenu.tsx";
import { moveWords } from "./sceneMoves.ts";
import { sceneOnPage } from "./sceneOnPage.ts";
import type { Selecting } from "./useSelection.ts";
import { count } from "./words.ts";

interface SceneActionsProps extends Pick<ViewProps, "story" | "change" | "undo"> {
  readonly selecting: Pick<Selecting, "selected" | "select" | "open"> & {
    readonly areaProps: Partial<Selecting["areaProps"]>;
  };
  /** Off for a view where all of it is on the scenes themselves. */
  readonly hasMenu?: boolean;
  /** Whether the menu of a placed scene has "Split". */
  readonly canSplit?: boolean;
  /** What else the menu of a single scene has in this view. */
  readonly moreItems?: (scene: Scene) => readonly Item[];
  readonly className?: string;
  /** What shows the scenes. A click on an empty place in it clears the selection. */
  readonly children: ReactNode;
}

interface Actions {
  /** Makes a change that moves scenes, tells where they are now, and keeps the focus. */
  readonly move: (
    ids: readonly string[],
    run: (story: Story) => StoryEdit<unknown, unknown>,
  ) => void;
  /** Deletes scenes, and shows the message with "Undo". */
  readonly remove: (ids: readonly string[]) => void;
  /** While scenes are dragged, the keys do nothing to them. */
  readonly pause: (isPaused: boolean) => void;
}

const ActionsContext = createContext<Actions>({
  move: () => {},
  remove: () => {},
  pause: () => {},
});

// It belongs to what is in this file, and has no use without it.
// oxlint-disable-next-line react/only-export-components
export const useSceneActions = () => useContext(ActionsContext);

/** How long a press lasts that opens the menu, in milliseconds. */
const LONG = 550;
/** A pointer that goes further than this, in pixels, doesn't press. */
const STILL = 8;

/**
 * What can be done to the selected scenes, the same in every view: the keys, the menu, and the
 * message after deleting. A view puts this around its scenes.
 */
export function SceneActions({
  story,
  change,
  undo,
  selecting,
  hasMenu = true,
  canSplit = false,
  moreItems,
  className,
  children,
}: SceneActionsProps) {
  const { selected, select, open, areaProps } = selecting;
  const [said, setSaid] = useState("");
  const [menu, setMenu] = useState<{ ids: readonly string[]; x: number; y: number } | null>(null);
  // The message goes as soon as "Undo" would take back something else.
  const [deleted, setDeleted] = useState<{ words: string; first: string; story: Story } | null>(
    null,
  );
  const message = deleted?.story === story ? deleted : null;
  const isPaused = useRef(false);
  const undoButton = useRef<HTMLButtonElement>(null);

  // A scene that moves can be a new element in its new place, and one that is deleted is gone.
  const wanted = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (document.activeElement !== document.body || wanted.current === null) return;
    (sceneOnPage(wanted.current) ?? undoButton.current)?.focus();
    // While a menu closes, the page can't have the focus yet, and the menu gives it a moment later.
    if (document.activeElement !== document.body) wanted.current = null;
  }, [story]);

  function move(ids: readonly string[], run: (story: Story) => StoryEdit<unknown, unknown>) {
    const focused = document.activeElement?.closest<HTMLElement>("[data-scene]");
    wanted.current = focused?.dataset.scene ?? wanted.current;
    const edit = attempt(story, change, run);
    setSaid(edit.ok ? moveWords(story, edit.story, ids) : "Nothing moved.");
  }

  function unplace(ids: readonly string[]) {
    const placed = story.scenes.filter(({ id, chapter }) => chapter !== null && ids.includes(id));
    const own = placed.map(({ id }) => id);
    move(own, (now) => moveScenes(now, own, { endOf: null }));
  }

  function remove(ids: readonly string[]) {
    const next = neighborOf(ids);
    const edit = attempt(story, change, (now) => deleteScenes(now, ids));
    if (!edit.ok) return;
    const [scene] = edit.thing;
    const what = ids.length === 1 ? `“${sceneTitle(scene)}”` : count(ids.length, "scene");
    // Without a scene there is still the button that brings them back.
    wanted.current = next ?? "";
    setSaid("");
    setDeleted({ words: `Deleted ${what}.`, first: scene.id, story: edit.story });
  }

  function split(id: string) {
    const edit = attempt(story, change, (now) => addSceneAt(now, { after: id }));
    const scene = story.scenes.find((each) => each.id === id);
    if (edit.ok && scene) setSaid(`${sceneTitle(edit.thing)} added after “${sceneTitle(scene)}”.`);
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { key, altKey, shiftKey, metaKey, ctrlKey } = event;
    if (selected.length === 0 || event.defaultPrevented || keysAreTaken(event.target)) return;
    if (altKey || shiftKey || isPaused.current) return;
    if (metaKey || ctrlKey) {
      if (key !== "ArrowLeft" && key !== "ArrowRight") return;
      const direction = key === "ArrowLeft" ? "earlier" : "later";
      move(selected, (now) => ({
        ok: true,
        story: stepScenes(now, selected, direction),
        thing: null,
      }));
    } else if (key.toLowerCase() === "u") {
      unplace(selected);
    } else if (key === "Delete" || key === "Backspace") {
      remove(selected);
    } else {
      return;
    }
    // Otherwise the browser goes back a page.
    event.preventDefault();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  // Edit scene takes the focus, which it can only do once the menu is gone.
  const opening = useRef<string | null>(null);
  const onMenuClosed = useEffectEvent(() => {
    const id = opening.current;
    opening.current = null;
    if (id !== null) open(id);
  });
  useEffect(() => {
    if (menu === null) onMenuClosed();
  }, [menu]);

  function openMenu(id: string, x: number, y: number) {
    const isSelected = selected.includes(id);
    if (!isSelected) select(id);
    // The menu gives the focus back to the scene, which a finger hasn't focused.
    wanted.current = id;
    setMenu({ ids: isSelected ? selected : [id], x, y });
  }
  const press = useRef<{ timer: number; x: number; y: number } | null>(null);
  const release = () => {
    clearTimeout(press.current?.timer);
    press.current = null;
  };
  useEffect(() => () => clearTimeout(press.current?.timer), []);
  const pressing = {
    onPointerDown({ target, button, ctrlKey, clientX: x, clientY: y }: PointerEvent) {
      release();
      const id = sceneAt(target);
      if (id === null || button !== 0 || ctrlKey) return;
      press.current = { x, y, timer: window.setTimeout(() => openMenu(id, x, y), LONG) };
    },
    onPointerMove({ clientX, clientY }: PointerEvent) {
      const from = press.current;
      if (from && Math.hypot(clientX - from.x, clientY - from.y) > STILL) release();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onPointerLeave: release,
    onContextMenu(event: MouseEvent) {
      release();
      const id = sceneAt(event.target);
      if (id === null) return;
      event.preventDefault();
      openMenu(id, event.clientX, event.clientY);
    },
  };

  const pause = (value: boolean) => {
    isPaused.current = value;
  };
  return (
    <ActionsContext value={{ move, remove, pause }}>
      <div className={className} {...areaProps} {...(hasMenu && pressing)}>
        {children}
      </div>
      {menu && (
        <SceneMenu
          x={menu.x}
          y={menu.y}
          items={itemsFor(menu.ids)}
          onClose={() => setMenu(null)}
          focusAfter={() => {
            const id = wanted.current;
            wanted.current = null;
            return id === null ? null : (sceneOnPage(id) ?? undoButton.current);
          }}
        />
      )}
      <output className={styles.said}>{said}</output>
      <output className={styles.message}>
        {message && (
          <span>
            {message.words}{" "}
            <button
              ref={undoButton}
              type="button"
              onClick={() => {
                wanted.current = message.first;
                undo();
              }}
            >
              Undo
            </button>
          </span>
        )}
      </output>
    </ActionsContext>
  );

  function itemsFor(ids: readonly string[]): MenuItems {
    const scenes = story.scenes.filter(({ id }) => ids.includes(id));
    const placed = scenes.filter(({ chapter }) => chapter !== null).length;
    const several = (what: string, number: number) =>
      ids.length === 1 ? what : `${what} ${count(number, "scene")}`;
    const [id] = ids;
    return {
      actions: [
        ids.length === 1 && {
          label: "Open",
          run() {
            wanted.current = null;
            opening.current = id;
          },
        },
        canSplit && ids.length === 1 && placed === 1 && { label: "Split", run: () => split(id) },
        ...(ids.length === 1 ? (moreItems?.(scenes[0]) ?? []) : []),
        placed > 0 && { label: several("Unplace", placed), run: () => unplace(ids) },
      ].filter((item) => item !== false),
      remove: { label: several("Delete", ids.length), run: () => remove(ids) },
    };
  }
}

/** The scene under the pointer, unless it is over a field, which has a menu of its own. */
function sceneAt(target: EventTarget): string | null {
  if (!(target instanceof Element) || keysAreTaken(target)) return null;
  return target.closest<HTMLElement>("[data-scene]")?.dataset.scene ?? null;
}

/** The scene that follows these in the view, or else the one before them. */
function neighborOf(ids: readonly string[]): string | null {
  const all = [...document.querySelectorAll<HTMLElement>("[data-scene]")].map(
    ({ dataset }) => dataset.scene ?? "",
  );
  const isLeft = (id: string) => !ids.includes(id);
  const last = all.findLastIndex((id) => !isLeft(id));
  return all.slice(last + 1).find(isLeft) ?? all.slice(0, last).findLast(isLeft) ?? null;
}
