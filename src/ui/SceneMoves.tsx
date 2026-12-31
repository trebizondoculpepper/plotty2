import { allChapters } from "../model/placement.ts";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import type { ChapterOnTrack, ChapterSpot } from "../model/chapters.ts";
import { moveScenes, type SceneSpot } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";
import { BY_GRIP, PLUGINS, pointerIn } from "./dragging.ts";
import { useSceneActions } from "./SceneActions.tsx";
import { chapterSpotUnder, movingWith, spotUnder } from "./sceneMoves.ts";
import styles from "./SceneMoves.module.css";
import { CHAPTER, DragContext, NO_DRAG } from "./useMovableScene.ts";

interface SceneMovesProps {
  readonly story: Story;
  readonly selected: readonly string[];
  /** For a view where chapters can be dragged too. */
  readonly onMoveChapter?: (id: string, spot: ChapterSpot | ChapterOnTrack) => void;
  /** Where scenes land that are dropped at a point of the window, for a view that isn't a list. */
  readonly spotAt?: (x: number, y: number) => SceneSpot | null;
  /** Names the place where scenes would land, for a view where that isn't plain to see. */
  readonly spotWords?: (spot: SceneSpot) => string;
  /** The same two for chapters. */
  readonly chapterSpotAt?: (
    x: number,
    y: number,
    moving: string,
  ) => ChapterSpot | ChapterOnTrack | null;
  readonly chapterSpotWords?: (spot: ChapterSpot | ChapterOnTrack) => string;
  readonly children: ReactNode;
}

/**
 * Dragging scenes, the same in every view that shows them in lists. A view puts this inside
 * `SceneActions` and around its scenes, and uses `useMovableScene` for each and `useDropEnd` for
 * the rest of each list. Each move is one change of the story, made at the drop.
 */
export function SceneMoves({
  story,
  selected,
  onMoveChapter,
  spotAt = spotUnder,
  spotWords,
  chapterSpotAt = chapterSpotUnder,
  chapterSpotWords,
  children,
}: SceneMovesProps) {
  const [drag, setDrag] = useState(NO_DRAG);
  const isDragging = drag !== NO_DRAG;
  const { move, pause } = useSceneActions();

  const pointer = useRef({ x: 0, y: 0 });
  function look(chapter: string | null) {
    if (chapter !== null) {
      const chapterSpot = chapterSpotAt(pointer.current.x, pointer.current.y, chapter);
      setDrag((now) => (isSame(now.chapterSpot, chapterSpot) ? now : { ...now, chapterSpot }));
      return;
    }
    const spot = spotAt(pointer.current.x, pointer.current.y);
    setDrag((now) => (isSame(now.spot, spot) ? now : { ...now, spot }));
  }
  const onScroll = useEffectEvent(() => look(drag.movingChapter));
  useEffect(() => {
    if (!isDragging) return undefined;
    // Near an edge the lists scroll, and the pointer may stay where it is.
    const listen = () => onScroll();
    window.addEventListener("scroll", listen, true);
    return () => window.removeEventListener("scroll", listen, true);
  }, [isDragging]);

  const first = story.scenes.find(({ id }) => id === drag.moving[0]);
  const held = allChapters(story).find(({ id }) => id === drag.movingChapter);
  const several = drag.moving.length > 1 ? `${drag.moving.length} scenes` : undefined;
  const label = held ? chapterTitle(held, story) : (several ?? (first && sceneTitle(first)));
  const place = held
    ? chapterSpotWords && drag.chapterSpot && chapterSpotWords(drag.chapterSpot)
    : spotWords && drag.spot && spotWords(drag.spot);
  const hasWords = held ? chapterSpotWords !== undefined : spotWords !== undefined;
  return (
    <DragDropProvider
      sensors={BY_GRIP}
      plugins={PLUGINS}
      onDragStart={({ operation }) => {
        const id = String(operation.source?.id);
        const isChapter = operation.source?.type === CHAPTER;
        setDrag(
          isChapter
            ? { ...NO_DRAG, movingChapter: id }
            : { ...NO_DRAG, moving: movingWith(id, selected) },
        );
        pause(true);
      }}
      onDragMove={(event) => {
        pointer.current = pointerIn(event);
        // The first move can come before the start of the drag is in the state.
        const { source } = event.operation;
        look(source?.type === CHAPTER ? String(source.id) : null);
      }}
      onDragEnd={(event) => {
        const id = String(event.operation.source?.id);
        const moving = movingWith(id, selected);
        const { x, y } = pointerIn(event);
        const spot = event.canceled ? null : spotAt(x, y);
        setDrag(NO_DRAG);
        pause(false);
        if (event.operation.source?.type === CHAPTER) {
          const to = event.canceled ? null : chapterSpotAt(x, y, id);
          if (to) onMoveChapter?.(id, to);
          return;
        }
        if (spot) move(moving, (now) => moveScenes(now, moving, spot));
      }}
    >
      <DragContext value={drag}>{children}</DragContext>
      <DragOverlay className={styles.overlay} dropAnimation={null}>
        {label !== undefined && (
          <div aria-hidden="true" className={styles.label}>
            {label}
            {hasWords && <small>{place ?? "Nowhere"}</small>}
          </div>
        )}
      </DragOverlay>
    </DragDropProvider>
  );
}

function isSame(
  one: SceneSpot | ChapterSpot | ChapterOnTrack | null,
  other: SceneSpot | ChapterSpot | ChapterOnTrack | null,
): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}
