import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { activeIdeas } from "../../model/ideas.ts";
import type { Story } from "../../model/story.ts";
import { useDockRoom } from "../../windows/useDockRoom.ts";

/** A note that has a window of its own. */
export interface Detached {
  /** The id of its passage. */
  readonly id: string;
  /** Its place among the windows of notes, from 0. */
  readonly slot: number;
  /** Each time this grows, the focus goes to its field. */
  readonly focusCount: number;
}

/**
 * The notes that the author took out of the margin. One that was deleted or resolved isn't among them,
 * and doesn't come back to them with Undo.
 */
export function useDetached(
  story: Story,
  /** Called when the window got too small for them, with the id of the one that had the focus. */
  onSmall: (focused: string | null) => void,
) {
  const [detached, setDetached] = useState<readonly Detached[]>([]);
  const hasRoom = useDockRoom() > 0;
  const there = useMemo(() => {
    const scenes = new Set(story.scenes.map(({ id }) => id));
    const passages = activeIdeas(story).flatMap((idea) => idea.passages);
    return new Set(passages.filter(({ scene }) => scenes.has(scene)).map(({ id }) => id));
  }, [story]);
  if (detached.some(({ id }) => !there.has(id)))
    setDetached(detached.filter(({ id }) => there.has(id)));

  const onResize = useEffectEvent(() => {
    if (detached.length === 0 || hasRoom) return;
    // Also when its title or a button of the window has the focus.
    const own = document.activeElement?.closest("[data-window]");
    const holder = own?.querySelector<HTMLElement>("[data-holds-note]");
    setDetached([]);
    onSmall(holder?.dataset.holdsNote ?? null);
  });
  useEffect(() => {
    // The page is laid out for the new size by then.
    const frame = requestAnimationFrame(onResize);
    return () => cancelAnimationFrame(frame);
  }, [hasRoom]);

  const isDetached = (id: string) => detached.some((each) => each.id === id);
  return {
    detached,
    isDetached,
    hasRoom,
    detach(id: string) {
      if (isDetached(id)) return;
      const slots = new Set(detached.map(({ slot }) => slot));
      let slot = 0;
      while (slots.has(slot)) slot++;
      setDetached([...detached, { id, slot, focusCount: 1 }]);
    },
    focus: (id: string) =>
      setDetached((all) =>
        all.map((each) => (each.id === id ? { ...each, focusCount: each.focusCount + 1 } : each)),
      ),
    giveBack: (id: string) => setDetached((all) => all.filter((each) => each.id !== id)),
  };
}
