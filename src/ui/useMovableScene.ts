import { useDraggable } from "@dnd-kit/react";
import { createContext, useContext } from "react";
import type { ChapterPlace } from "../model/chapters.ts";
import type { SceneSpot } from "../model/sceneOrder.ts";
import { dropEnd, dropScene } from "./sceneMoves.ts";
import styles from "./SceneMoves.module.css";

/** What is being dragged, and where it would land. */
interface Drag {
  /** The scenes. */
  readonly moving: readonly string[];
  /** Or the chapter. */
  readonly movingChapter: string | null;
  readonly spot: SceneSpot | null;
  /** Where a chapter that is being dragged would land. */
  readonly chapterSpot: ChapterPlace | null;
}

export const NO_DRAG: Drag = { moving: [], movingChapter: null, spot: null, chapterSpot: null };
export const CHAPTER = "chapter";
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

/** Lets chapters be dropped on what stands after all that are outside the book, to land last there. */
export function useDropLast() {
  const { chapterSpot: spot } = useContext(DragContext);
  const isOver = spot !== null && "endOf" in spot;
  return { "data-drop-chapter": "", "data-side": isOver ? "before" : undefined } as const;
}

/**
 * Lets a chapter be dragged, by its heading if that has the `handleRef`, and others be dropped before or after it. `SceneMoves`
 * needs `onMoveChapter` for it.
 */
export function useMovableChapter(id: string) {
  const { chapterSpot: spot, movingChapter } = useContext(DragContext);
  const { ref, handleRef } = useDraggable({ id, type: CHAPTER });
  const isBefore = spot !== null && "before" in spot && spot.before === id;
  const isAfter = spot !== null && "after" in spot && spot.after === id;
  return {
    moveProps: { ref, "data-drop-chapter": id },
    side: isBefore ? "before" : isAfter ? "after" : undefined,
    handleRef,
    isMoving: movingChapter === id,
  } as const;
}
