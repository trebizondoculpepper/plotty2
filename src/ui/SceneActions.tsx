import { placedIn } from "../model/placement.ts";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  addSceneAt,
  moveScenes,
  stepScenes,
  storyOrder,
  type SceneSpot,
} from "../model/sceneOrder.ts";
import { addStamp, removeStamp, stampSign, stampTags } from "../model/stamps.ts";
import { hasTag } from "../model/tagFilter.ts";
import { isTextStamp } from "../model/tags.ts";
import { addSix } from "../model/utilityTags.ts";
import { recolor, sharedColor } from "../model/recolor.ts";
import {
  deleteScenes,
  type Color,
  type Scene,
  type Story,
  type StoryEdit,
  type Tag,
} from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";
import { AddNote } from "./AddNote.tsx";
import { keysAreTaken, pressIsTaken } from "./keys.ts";
import styles from "./SceneActions.module.css";
import { SceneMenu, type Item, type MenuItems } from "./SceneMenu.tsx";
import { addWords, moveWords } from "./sceneMoves.ts";
import { ADD_USUAL, stampScenes } from "./stampScenes.ts";
import { StampWords } from "./StampWords.tsx";
import { GetInfoContext, getInfoItem } from "./getInfo.ts";
import { IdeaLightsContext } from "./ideaLights.ts";
import { LinkIdea } from "./LinkIdea.tsx";
import { MoveScenes } from "./MoveScenes.tsx";
import { NewRelationship } from "./NewRelationship.tsx";
import { sceneOnPage } from "./sceneOnPage.ts";
import { useAfterClosing } from "./useAfterClosing.ts";
import { BarContext } from "./barContext.ts";
import { RELATE } from "./relate.ts";
import { useMenuPress } from "./useMenuPress.ts";
import type { Selecting } from "./useSelection.ts";
import { count } from "./words.ts";
import { useSaid } from "./useSaid.ts";

interface SceneActionsProps extends Pick<ViewProps, "story" | "change" | "undo"> {
  readonly selecting: Pick<Selecting, "selected" | "select" | "open"> & {
    readonly areaProps: Partial<Selecting["areaProps"]>;
  };
  /** Off for a view where all of it is on the scenes themselves. */
  readonly hasMenu?: boolean;
  /** Whether the menu of a placed scene has "Split". */
  readonly canSplit?: boolean;
  /** Opens the Jotter at a scene. */
  readonly onJotter?: (id: string) => void;
  /** What else the menu of a single scene has in this view. */
  readonly moreItems?: (scene: Scene, create: (spot: SceneSpot) => void) => readonly Item[];
  /** Where scenes go that are unplaced. Without it, that is after the last unplaced one. */
  readonly unplacedSpot?: (ids: readonly string[]) => SceneSpot;
  /** What is selected instead of scenes, which the button is for then. */
  readonly others?: {
    readonly label: string;
    readonly isOpen: boolean;
    /** Opens its menu at a point of the window. */
    readonly open: (x: number, y: number) => void;
  } | null;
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
  /** Asks for a place to move scenes to. */
  readonly place: (ids: readonly string[]) => void;
  /** Adds a scene, and selects it. With "Undo" the focus goes back to what has this `data-add`. */
  readonly add: (spot: SceneSpot, from: string) => void;
  /** The same, and opens it in the Scene Inspector. */
  readonly create: (spot: SceneSpot, from: string) => void;
  /** Deletes scenes, and shows the message with "Undo". */
  readonly remove: (ids: readonly string[]) => void;
  /** While scenes are dragged, the keys do nothing to them. */
  readonly pause: (isPaused: boolean) => void;
  /** Opens the menu of a scene below a button, which gets the focus back. */
  readonly openMenu: (id: string, button: HTMLElement) => void;
  /** What the menu of these scenes has, for a menu that has more than that. */
  readonly itemsFor: (ids: readonly string[], later: Later) => MenuItems["actions"];
}

/** Does something once the menu is gone. What the menu was opened at has the focus by then, unless told otherwise. */
export interface Later {
  readonly after: (run: () => void, keepsFocus?: boolean) => void;
}

const ActionsContext = createContext<Actions>({
  move: () => {},
  place: () => {},
  add: () => {},
  create: () => {},
  remove: () => {},
  pause: () => {},
  openMenu: () => {},
  itemsFor: () => [],
});

// It belongs to what is in this file, and has no use without it.
// oxlint-disable-next-line react/only-export-components
export const useSceneActions = () => useContext(ActionsContext);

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
  onJotter,
  moreItems,
  unplacedSpot = () => ({ endOf: null }),
  others = null,
  className,
  children,
}: SceneActionsProps) {
  const { selected, select, open, areaProps } = selecting;
  const lights = useContext(IdeaLightsContext);
  const getInfo = useContext(GetInfoContext);
  const [said, setSaid] = useSaid();
  const [menu, setMenu] = useState<{ ids: readonly string[]; x: number; y: number } | null>(null);
  /** The scenes that are about to get a stamp with words. */
  const [wording, setWording] = useState<{ ids: readonly string[]; tag: Tag } | null>(null);
  /** The scenes that are about to be moved to a place that is chosen from lists. */
  const [placing, setPlacing] = useState<readonly string[] | null>(null);
  /** The scene that is about to get an idea. */
  const [thinking, setThinking] = useState<{ id: string; isNew: boolean } | null>(null);
  /** The scenes that are about to be connected by an idea. */
  const [relating, setRelating] = useState<readonly string[] | null>(null);
  const pondered = story.scenes.find(({ id }) => id === thinking?.id);
  const IdeaWindow = thinking?.isNew ? AddNote : LinkIdea;
  // The message goes as soon as "Undo" would take back something else.
  const [deleted, setDeleted] = useState<{ words: string; first: string; story: Story } | null>(
    null,
  );
  const message = deleted?.story === story ? deleted : null;
  const isPaused = useRef(false);
  const undoButton = useRef<HTMLButtonElement>(null);

  // A scene that moves can be a new element in its new place, and one that is deleted is gone.
  const wanted = useRef<string | null>(null);
  /** The scene that has the focus, or something in it. */
  const held = useRef<string | null>(null);
  const earlier = useRef(story);
  /** The story before the last change, where a scene that is gone still has its neighbours. */
  const last = useRef(story);
  const added = useRef<{ scene: string; from: string; isNew: boolean } | null>(null);
  useLayoutEffect(() => {
    if (added.current) {
      const { scene, from, isNew } = added.current;
      const element = sceneOnPage(scene);
      if (isNew) element?.focus();
      else if (!element && document.activeElement === document.body) {
        document.querySelector<SVGElement>(`[data-add="${CSS.escape(from)}"]`)?.focus();
      }
      added.current = element ? { scene, from, isNew: false } : null;
    }
    const before = earlier.current;
    earlier.current = story;
    last.current = before;
    if (document.activeElement !== document.body) return;
    if (wanted.current === null) {
      // The change came from elsewhere, such as "Undo", and took the scene with the focus along.
      if (held.current !== null) sceneOrNeighbor(held.current, before)?.focus();
      return;
    }
    (
      sceneOnPage(wanted.current) ??
      undoButton.current ??
      besideOrTab(wanted.current, before)
    )?.focus();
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
    const placed = story.scenes.filter(placedIn(story)).filter(({ id }) => ids.includes(id));
    const own = placed.map(({ id }) => id);
    move(own, (now) => moveScenes(now, own, unplacedSpot(own)));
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

  function add(spot: SceneSpot, from: string): string | null {
    const edit = attempt(story, change, (now) => addSceneAt(now, spot));
    if (!edit.ok) return null;
    const { id } = edit.thing;
    select(id);
    added.current = { scene: id, from, isNew: true };
    setSaid(addWords(edit.story, edit.thing));
    return id;
  }

  function create(spot: SceneSpot, from: string) {
    const id = add(spot, from);
    if (id !== null) open(id);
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

  const afterMenu = useAfterClosing(menu !== null);
  const bar = useContext(BarContext);
  const menuButton = useRef<HTMLButtonElement>(null);
  /** The button that the menu was opened with, which then gets the focus back. */
  const opener = useRef<HTMLElement | null>(null);

  function openBelow(ids: readonly string[], button: HTMLElement) {
    const { left, bottom } = button.getBoundingClientRect();
    opener.current = button;
    [wanted.current] = ids;
    setMenu({ ids, x: left, y: bottom });
  }

  function openFromButton() {
    if (others && menuButton.current) {
      const { left, bottom } = menuButton.current.getBoundingClientRect();
      others.open(left, bottom);
      return;
    }
    if (selected.length === 0) setSaid("Select a scene first.");
    else if (menuButton.current) openBelow(selected, menuButton.current);
  }

  function openMenu(id: string, x: number, y: number) {
    const isSelected = selected.includes(id);
    if (!isSelected) select(id);
    // The menu gives the focus back to the scene, which a finger hasn't focused.
    wanted.current = id;
    opener.current = buttonInRow(document.activeElement, id);
    setMenu({ ids: isSelected ? selected : [id], x, y });
  }
  const pressing = useMenuPress(sceneAt, openMenu);

  const pause = (value: boolean) => {
    isPaused.current = value;
  };
  return (
    <ActionsContext
      value={{
        ...{ move, place: setPlacing, add, create, remove, pause },
        openMenu(id, button) {
          select(id);
          openBelow([id], button);
        },
        itemsFor,
      }}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the scenes take the keys */}
      <div
        className={className}
        {...areaProps}
        {...(hasMenu && pressing)}
        onFocus={({ target }) => {
          held.current = target.closest<HTMLElement>("[data-scene]")?.dataset.scene ?? null;
        }}
        // Not when the scene itself goes from the page.
        onBlur={() => {
          held.current = null;
        }}
        onKeyDown={(event) => {
          if (hasMenu) pressing.onKeyDown(event);
          areaProps.onKeyDown?.(event);
        }}
      >
        {children}
      </div>
      {hasMenu &&
        bar &&
        createPortal(
          <button
            ref={menuButton}
            type="button"
            aria-haspopup="menu"
            aria-expanded={others ? others.isOpen : menu !== null}
            aria-disabled={selected.length === 0 && !others}
            data-tour="actions"
            data-opens-other={others ? true : undefined}
            onClick={openFromButton}
          >
            {others?.label ?? "Scene actions"}
          </button>,
          bar,
        )}
      {menu && (
        <SceneMenu
          x={menu.x}
          y={menu.y}
          items={{
            actions: itemsFor(menu.ids, { after: afterThisMenu }),
            remove: {
              label: menu.ids.length === 1 ? "Delete" : `Delete ${count(menu.ids.length, "scene")}`,
              run: () => remove(menu.ids),
            },
          }}
          onClose={() => setMenu(null)}
          focusAfter={() => {
            const id = wanted.current;
            wanted.current = null;
            if (id === null) return null;
            // It can be gone together with its scene.
            if (opener.current?.isConnected) return opener.current;
            return sceneOnPage(id) ?? undoButton.current ?? besideOrTab(id, last.current);
          }}
        />
      )}
      {wording && (
        <StampWords
          sign={stampSign(wording.tag)}
          onDone={(words) => {
            stampScenes(story, change, (now) => addStamp(now, wording.ids, wording.tag.id, words));
            setWording(null);
          }}
          onClose={() => setWording(null)}
        />
      )}
      {pondered && (
        <IdeaWindow
          story={story}
          change={change}
          link={{ kind: "scene", id: pondered.id }}
          name={sceneTitle(pondered)}
          onSaid={setSaid}
          onClose={() => setThinking(null)}
        />
      )}
      {relating && (
        <NewRelationship
          story={story}
          change={change}
          ids={relating}
          onSaid={setSaid}
          onClose={() => setRelating(null)}
        />
      )}
      {placing && (
        <MoveScenes
          story={story}
          ids={placing}
          onMove={(spot) => {
            wanted.current = placing[0];
            move(placing, (now) => moveScenes(now, placing, spot));
            setPlacing(null);
          }}
          onClose={() => setPlacing(null)}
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

  function afterThisMenu(run: () => void, keepsFocus = false) {
    const [id] = menu?.ids ?? [null];
    const button = id === null ? null : buttonInRow(opener.current, id);
    wanted.current = null;
    afterMenu(() => {
      // A dialog gives the focus back to what has it now.
      if (!keepsFocus) (button?.isConnected ? button : sceneOnPage(id))?.focus();
      run();
    });
  }

  function stampItem(
    ids: readonly string[],
    scenes: readonly Scene[],
    tag: Tag,
    later: Later,
  ): Item {
    const what = `${stampSign(tag)} ${tag.name}`;
    if (scenes.every((scene) => hasTag(scene, tag.id))) {
      return {
        label: `Remove stamp: ${what}`,
        run: () => stampScenes(story, change, (now) => removeStamp(now, ids, tag.id)),
      };
    }
    return {
      label: `Stamp: ${what}`,
      run() {
        if (isTextStamp(tag)) later.after(() => setWording({ ids, tag }));
        else stampScenes(story, change, (now) => addStamp(now, ids, tag.id));
      },
    };
  }

  function ideaItem(label: string, id: string, isNew: boolean, later: Later): Item {
    return { label, run: () => later.after(() => setThinking({ id, isNew })) };
  }

  function createFromMenu(spot: SceneSpot) {
    wanted.current = null;
    afterMenu(() => create(spot, "unplaced"));
  }

  function itemsFor(ids: readonly string[], later: Later): MenuItems["actions"] {
    const scenes = story.scenes.filter(({ id }) => ids.includes(id));
    const placed = scenes.filter(placedIn(story)).length;
    const several = (what: string, number: number) =>
      ids.length === 1 ? what : `${what} ${count(number, "scene")}`;
    const [id] = ids;
    return [
      ids.length === 1 && {
        label: "Scene Inspector",
        run: () => later.after(() => open(id), true),
      },
      ids.length === 1 &&
        lights.counts.has(id) && {
          label: `Linked ideas (${lights.counts.get(id)})`,
          run: () => later.after(() => lights.onOpen({ kind: "scene", id })),
        },
      onJotter !== undefined &&
        ids.length === 1 && {
          label: "Jotter",
          run: () => later.after(() => onJotter(id)),
        },
      canSplit && ids.length === 1 && placed === 1 && { label: "Split", run: () => split(id) },
      canSplit &&
        ids.length === 1 &&
        placed === 1 && {
          label: "Add before",
          run() {
            wanted.current = null;
            afterMenu(() => add({ before: id }, `before-${id}`));
          },
        },
      ...(ids.length === 1 ? (moreItems?.(scenes[0], createFromMenu) ?? []) : []),
      ids.length === 1 && ideaItem("Add note…", id, true, later),
      ids.length === 1 && ideaItem("Link existing idea…", id, false, later),
      ids.length > 1 && {
        label: RELATE,
        run: () => later.after(() => setRelating(ids)),
      },
      {
        label: ids.length === 1 ? "Stamps" : `Stamp ${count(ids.length, "scene")}`,
        items:
          stampTags(story).length === 0
            ? [
                {
                  label: ADD_USUAL,
                  run() {
                    change(addSix);
                    setSaid("Six stamps added.");
                  },
                },
              ]
            : stampTags(story).map((tag) => stampItem(ids, scenes, tag, later)),
      },
      {
        label:
          ids.length === 1 ? "Change colour" : `Change colour of ${count(ids.length, "scene")}`,
        none: "Automatic colour",
        color: sharedColor(scenes),
        pick: (color: Color | null) =>
          attempt(story, change, (now) => recolor(now, "scenes", ids, color)),
      },
      {
        label: ids.length === 1 ? "Move to…" : `Move ${count(ids.length, "scene")} to…`,
        run: () => later.after(() => setPlacing(ids)),
      },
      {
        ...getInfoItem(ids.length === 1),
        run: () => later.after(() => getInfo("scene", id)),
      },
      placed > 0 && { label: several("Unplace", placed), run: () => unplace(ids) },
    ].filter((item) => item !== false);
  }
}

/** The scene under the pointer, unless it is over a field, which has a menu of its own. The title on a small card has the menu of the scene until the author writes in it. */
function sceneAt(target: EventTarget): string | null {
  if (!(target instanceof Element)) return null;
  if (pressIsTaken(target)) return null;
  const scene = target.closest<HTMLElement>("[data-scene]")?.dataset.scene;
  // In a row of a table only the title is the scene, and all of the row has its menu.
  return scene ?? target.closest<HTMLElement>("[data-row-of]")?.dataset.rowOf ?? null;
}

/** A button in the row of a table that is about the scene, such as "⋮", which gets the focus back. */
function buttonInRow(element: Element | null, id: string): HTMLButtonElement | null {
  if (!(element instanceof HTMLButtonElement)) return null;
  return element.closest<HTMLElement>("[data-row-of]")?.dataset.rowOf === id ? element : null;
}

/** What shows a scene, or if it is gone, the next one that was there with it. */
function sceneOrNeighbor(id: string, story: Story): HTMLElement | null {
  const order = storyOrder(story).map((scene) => scene.id);
  const at = order.indexOf(id);
  const nearby = [id, ...order.slice(at + 1), ...order.slice(0, Math.max(0, at)).toReversed()];
  return nearby.reduce<HTMLElement | null>((found, each) => found ?? sceneOnPage(each), null);
}

/**
 * For when a scene went where the view doesn't show it, such as to the unplaced ring of the wheel
 * while that is hidden.
 */
function besideOrTab(id: string, before: Story): HTMLElement | null {
  const tab = '[role="tab"][aria-selected="true"]';
  return sceneOrNeighbor(id, before) ?? document.querySelector<HTMLElement>(tab);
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
