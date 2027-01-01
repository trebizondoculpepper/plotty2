import { useEffect, useEffectEvent } from "react";
import { flushSync } from "react-dom";
import type { TextNotes } from "../../windows/textNotes.ts";
import { useDockRoom } from "../../windows/useDockRoom.ts";

/** Puts the notes that have windows back below the text when the page gets too small for them. */
export function useSmallPage(
  { onReturnAll }: TextNotes,
  /** Called after that, with the id of the one that had the focus, unless its window stays. */
  onSmall: (focused: string | null) => void,
) {
  const hasRoom = useDockRoom() > 0;
  const onResize = useEffectEvent(() => {
    if (hasRoom) return;
    // Also when its title or a button of the window has the focus.
    const own = document.activeElement?.closest("[data-window]");
    const holder = own?.querySelector<HTMLElement>("[data-holds-note]");
    const id = holder?.dataset.holdsNote ?? null;
    flushSync(onReturnAll);
    // One that is kept in every view is in the dock at the bottom now.
    onSmall(holder?.isConnected ? null : id);
  });
  useEffect(() => {
    // The page is laid out for the new size by then.
    const frame = requestAnimationFrame(onResize);
    return () => cancelAnimationFrame(frame);
  }, [hasRoom]);
  return hasRoom;
}
