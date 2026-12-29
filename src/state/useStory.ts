import { useCallback, useReducer } from "react";
import type { Story } from "../model/story.ts";
import { changeStory, newHistory, redo, replaceStory, undo, type History } from "./history.ts";

type Step = (history: History) => History;

/** The story that is open, with its undo. Every change to it goes through here. */
export function useStory(opened: Story) {
  const [{ story, past, future }, step] = useReducer(
    (history: History, next: Step) => next(history),
    opened,
    newHistory,
  );
  const change = useCallback((edit: (story: Story) => Story) => {
    const at = Date.now();
    step((history) => changeStory(history, edit, at));
  }, []);
  return {
    story,
    change,
    replace: useCallback((other: Story) => step((history) => replaceStory(history, other)), []),
    /** Begins with another story, before which there was none. */
    start: useCallback((other: Story) => step(() => newHistory(other)), []),
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo: useCallback(() => step(undo), []),
    redo: useCallback(() => step(redo), []),
  };
}
