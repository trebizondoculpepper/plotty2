import { useDraggable } from "@dnd-kit/react";
import { createContext, useContext } from "react";
import type { SceneSpot } from "../model/sceneOrder.ts";
import { dropEnd, dropScene } from "./sceneMoves.ts";
import styles from "./SceneMoves.module.css";

/** What is being dragged, and where it would land. */
interface Drag {
  readonly moving: readonly string[];
  readonly spot: SceneSpot | null;
}

export const NO_DRAG: Drag = { moving: [], spot: null };
export const DragContext = createContext(NO_DRAG);

/** Lets a scene be dragged by its grip, and others be dropped before or after it. */
export function useMovableScene(id: string) {
  const { moving, spot } = useContext(DragContext);
  const { ref, handleRef } = useDraggable({ id });
  const isMoving = moving.includes(id);
  const side =
    spot === null || isMoving
      ? undefined
      : "before" in spot && spot.before === id
        ? "before"
        : "after" in spot && spot.after === id
          ? "after"
          : undefined;
  return {
    moveProps: {
      ref,
      ...dropScene(id),
      className: [isMoving && styles.moving, side && styles[side]].filter(Boolean).join(" "),
    },
    gripRef: handleRef,
  };
}

/** Lets scenes be dropped on what holds a chapter or the unplaced scenes, to land at the end. */
export function useDropEnd(chapter: string | null) {
  const { spot } = useContext(DragContext);
  const isOver = spot !== null && "endOf" in spot && spot.endOf === chapter;
  return { ...dropEnd(chapter), className: isOver ? styles.end : "" };
}
