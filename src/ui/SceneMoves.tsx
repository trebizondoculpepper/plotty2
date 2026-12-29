import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { moveScenes, type SceneSpot } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { BY_GRIP, PLUGINS, pointerIn } from "./dragging.ts";
import { useSceneActions } from "./SceneActions.tsx";
import { movingWith, spotUnder } from "./sceneMoves.ts";
import styles from "./SceneMoves.module.css";
import { DragContext, NO_DRAG } from "./useMovableScene.ts";

interface SceneMovesProps {
  readonly story: Story;
  readonly selected: readonly string[];
  readonly children: ReactNode;
}

/**
 * Dragging scenes, the same in every view that shows them in lists. A view puts this inside
 * `SceneActions` and around its scenes, and uses `useMovableScene` for each and `useDropEnd` for
 * the rest of each list. Each move is one change of the story, made at the drop.
 */
export function SceneMoves({ story, selected, children }: SceneMovesProps) {
  const [drag, setDrag] = useState(NO_DRAG);
  const isDragging = drag !== NO_DRAG;
  const { move, pause } = useSceneActions();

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
      sensors={BY_GRIP}
      plugins={PLUGINS}
      onDragStart={({ operation }) => {
        const id = String(operation.source?.id);
        setDrag({ moving: movingWith(id, selected), spot: null });
        pause(true);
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
        pause(false);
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
    </DragDropProvider>
  );
}

function isSame(one: SceneSpot | null, other: SceneSpot | null): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}
