import {
  AutoScroller,
  Cursor,
  Feedback,
  PointerActivationConstraints,
  PointerSensor,
  PreventSelection,
} from "@dnd-kit/dom";
import {
  DragDropProvider,
  DragOverlay,
  type DragEndEvent,
  type DragMoveEvent,
} from "@dnd-kit/react";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { moveScenes, stepScenes, type SceneSpot } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { keysAreTaken } from "./keys.ts";
import { moveWords, movingWith, spotUnder } from "./sceneMoves.ts";
import styles from "./SceneMoves.module.css";
import { DragContext, NO_DRAG } from "./useMovableScene.ts";

interface SceneMovesProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly selected: readonly string[];
  readonly children: ReactNode;
}

/** Less than this, in pixels, is a click. */
const CLICK = 6;
const SENSORS = [
  PointerSensor.configure({
    activationConstraints: () => [new PointerActivationConstraints.Distance({ value: CLICK })],
  }),
];
// Not the one that tells screen readers to drag with keys, since other keys do that here.
const PLUGINS = [AutoScroller, Cursor, Feedback, PreventSelection];

/**
 * Moving scenes, the same in every view that shows them in lists. A view puts this around its
 * scenes, and uses `useMovableScene` for each and `useDropEnd` for the rest of each list. The keys
 * act on the selected scenes. Each move is one change of the story, made when it ends.
 */
export function SceneMoves({ story, change, selected, children }: SceneMovesProps) {
  const [drag, setDrag] = useState(NO_DRAG);
  const isDragging = drag !== NO_DRAG;
  const [said, setSaid] = useState("");
  // A scene that lands in another list is a new element there, and loses the focus.
  const focused = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = focused.current;
    focused.current = null;
    if (id === null || document.activeElement !== document.body) return;
    document.querySelector<HTMLElement>(`[data-scene="${CSS.escape(id)}"]`)?.focus();
  }, [story]);

  function move(ids: readonly string[], run: (story: Story) => ReturnType<typeof moveScenes>) {
    const scene = document.activeElement?.closest<HTMLElement>("[data-scene]");
    focused.current = scene?.dataset.scene ?? null;
    const edit = attempt(story, change, run);
    setSaid(edit.ok ? moveWords(story, edit.story, ids) : "Nothing moved.");
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { key, altKey, shiftKey, metaKey, ctrlKey } = event;
    if (selected.length === 0 || event.defaultPrevented || keysAreTaken(event.target)) return;
    if (altKey || shiftKey || isDragging) return;
    if (metaKey || ctrlKey) {
      if (key !== "ArrowLeft" && key !== "ArrowRight") return;
      const direction = key === "ArrowLeft" ? "earlier" : "later";
      move(selected, (now) => ({
        ok: true,
        story: stepScenes(now, selected, direction),
        thing: [],
      }));
    } else if (key.toLowerCase() === "u") {
      const placed = story.scenes.filter(
        ({ id, chapter }) => chapter !== null && selected.includes(id),
      );
      const ids = placed.map(({ id }) => id);
      move(ids, (now) => moveScenes(now, ids, { endOf: null }));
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

  const pointer = useRef({ x: 0, y: 0 });
  function look() {
    const spot = spotUnder(pointer.current.x, pointer.current.y);
    setDrag((now) => (isSame(now.spot, spot) ? now : { ...now, spot }));
  }
  const onScroll = useEffectEvent(look);
  useEffect(() => {
    if (!isDragging) return undefined;
    // Near an edge the lists scroll, and the pointer may stay where it is.
    const listen = () => onScroll();
    window.addEventListener("scroll", listen, true);
    return () => window.removeEventListener("scroll", listen, true);
  }, [isDragging]);

  const first = story.scenes.find(({ id }) => id === drag.moving[0]);
  return (
    <DragDropProvider
      sensors={SENSORS}
      plugins={PLUGINS}
      onDragStart={({ operation }) => {
        const id = String(operation.source?.id);
        setDrag({ moving: movingWith(id, selected), spot: null });
        setSaid("");
      }}
      onDragMove={(event) => {
        pointer.current = pointerIn(event);
        look();
      }}
      onDragEnd={(event) => {
        const moving = movingWith(String(event.operation.source?.id), selected);
        const { x, y } = pointerIn(event);
        const spot = event.canceled ? null : spotUnder(x, y);
        setDrag(NO_DRAG);
        if (spot) move(moving, (now) => moveScenes(now, moving, spot));
      }}
    >
      <DragContext value={drag}>{children}</DragContext>
      <DragOverlay className={styles.overlay} dropAnimation={null}>
        {first && (
          <div aria-hidden="true" className={styles.label}>
            {drag.moving.length > 1 ? `${drag.moving.length} scenes` : sceneTitle(first)}
          </div>
        )}
      </DragOverlay>
      <output className={styles.said}>{said}</output>
    </DragDropProvider>
  );
}

/** The library is a moment behind the pointer, and a quick drop would land in the last place. */
function pointerIn({ operation, nativeEvent }: DragMoveEvent | DragEndEvent) {
  if (nativeEvent instanceof PointerEvent) {
    return { x: nativeEvent.clientX, y: nativeEvent.clientY };
  }
  return operation.position.current;
}

function isSame(one: SceneSpot | null, other: SceneSpot | null): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}
