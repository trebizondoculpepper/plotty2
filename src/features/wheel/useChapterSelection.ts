import { useEffect, useState } from "react";
import { choose, NOTHING, present, step, type HowToChoose } from "../../state/selection.ts";
import { chapterOnPage } from "../../ui/chapterOnPage.ts";
import { keysAreTaken } from "../../ui/keys.ts";
import { useTellSelected } from "../../ui/useTellSelected.ts";

interface ChapterSelectionOptions {
  /** The chapters that show, those of the book first. */
  readonly order: readonly string[];
  /** Scenes and chapters are never selected at once. */
  readonly hasScenes: boolean;
  readonly onClearScenes: () => void;
  /** The chapter whose menu is open. */
  readonly menu: string | null;
  /** What asked for each click to add or take out. It is another one each time. */
  readonly several: object | null;
  readonly onSelected: (ids: readonly string[]) => void;
}

/** Selecting chapters on the wheel, by the rules for scenes. */
export function useChapterSelection(options: ChapterSelectionOptions) {
  const { order, hasScenes, onClearScenes, menu, several, onSelected } = options;
  const [kept, setKept] = useState(NOTHING);
  const [lastMenu, setLastMenu] = useState(menu);
  /** The one that is over, which the end of the selection does. */
  const [ended, setEnded] = useState(several);
  const selection = present(kept, order);
  const { chosen } = selection;
  const isAdding = several !== ended;
  if (isAdding && chosen.length === 0) setEnded(several);
  if (menu !== lastMenu) {
    // However it was opened, it is about what is selected.
    setLastMenu(menu);
    if (menu !== null && order.includes(menu) && !chosen.includes(menu)) {
      onClearScenes();
      setKept(choose(NOTHING, menu, order));
      setEnded(several);
    }
  } else if (hasScenes && kept !== NOTHING) {
    setKept(NOTHING);
  }
  useTellSelected(chosen, onSelected);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || keysAreTaken(event.target)) return;
      setKept(NOTHING);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return {
    selected: chosen,
    /** The one that a menu opens for. */
    last: chosen.find((id) => id === selection.last) ?? chosen.at(0) ?? null,
    clear: () => setKept(NOTHING),
    select(id: string, how: HowToChoose = {}) {
      onClearScenes();
      setKept(choose(selection, id, order, { ...how, toggle: how.toggle || isAdding }));
    },
    /** Selects the next one or the one before, and gives it the focus. */
    step(from: string, direction: 1 | -1, range: boolean) {
      const isChosen = chosen.includes(from);
      const isElsewhere = !isChosen && (chosen.length > 0 || from !== order[0]);
      const start = isElsewhere ? choose(NOTHING, from, order) : { ...selection, last: from };
      const next = step(start, order, direction, range);
      if (next.last === null) return;
      onClearScenes();
      setKept(next);
      chapterOnPage(next.last)?.focus();
    },
    /** Selects the first or the last one, or all up to there. */
    goTo(end: 0 | -1, range: boolean) {
      const id = order.at(end);
      if (id === undefined) return;
      onClearScenes();
      setKept(choose(selection, id, order, { range }));
      chapterOnPage(id)?.focus();
    },
    /** Moves only the focus, so that chapters can be selected that aren't side by side. */
    focusBeside: (from: string, direction: 1 | -1) =>
      chapterOnPage(order[order.indexOf(from) + direction] ?? from)?.focus(),
  };
}

export type ChapterSelecting = ReturnType<typeof useChapterSelection>;
