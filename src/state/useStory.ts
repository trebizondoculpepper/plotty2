import { useCallback, useReducer } from "react";
import type { Story } from "../model/story.ts";
import { changeStory, newHistory, redo, replaceStory, undo, type History } from "./history.ts";

/** The last thing that was undone or redone. */
export interface Turn {
  readonly how: "Undone" | "Redone";
  readonly before: Story;
  readonly after: Story;
}

interface Kept {
  readonly history: History;
  readonly turn: Turn | null;
  /** How often something was undone or redone. */
  readonly turns: number;
}

type Step = (kept: Kept) => Kept;

const start = (history: History): Kept => ({ history, turn: null, turns: 0 });

/** A step that only changes the history. */
const inHistory =
  (step: (history: History) => History): Step =>
  (kept) => ({ ...kept, history: step(kept.history) });

const turning =
  (how: Turn["how"], step: (history: History) => History): Step =>
  (kept) => {
    const history = step(kept.history);
    if (history === kept.history) return kept;
    const turn = { how, before: kept.history.story, after: history.story };
    return { history, turn, turns: kept.turns + 1 };
  };

/** The story that is open, with its undo, which can go back to before the page opened. Every change to it goes through here. */
export function useStory(opened: History) {
  const [{ history, turn, turns }, step] = useReducer(
    (kept: Kept, next: Step) => next(kept),
    opened,
    start,
  );
  const { story, past, future } = history;
  const change = useCallback((edit: (story: Story) => Story, isAlone?: boolean) => {
    const at = Date.now();
    step(inHistory((now) => changeStory(now, edit, at, isAlone)));
  }, []);
  return {
    story,
    change,
    /** One that was opened before can have a history of its own. */
    replace: useCallback(
      (other: Story, own?: History) => step(inHistory((now) => replaceStory(now, other, own))),
      [],
    ),
    past,
    future,
    /** Begins with another story, before which there was none. */
    start: useCallback((other: Story) => step(inHistory(() => newHistory(other))), []),
    /** What was undone or redone last, until the story changes again. */
    turn: turn?.after === story ? turn : null,
    turns,
    /** The story before the last step, which goes on while changes follow each other fast. */
    before: past.at(-1) ?? null,
    /** The story that Redo would bring back. */
    after: future.at(0) ?? null,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo: useCallback(() => step(turning("Undone", undo)), []),
    redo: useCallback(() => step(turning("Redone", redo)), []),
  };
}
