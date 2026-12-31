import { useEffect, useState } from "react";
import type { Story } from "../model/story.ts";
import type { Autosave } from "../state/autosave.ts";
import { EditLog } from "../state/editLog.ts";
import type { History } from "../state/history.ts";
import type { Turn } from "../state/useStory.ts";
import { changeWords } from "../ui/changeWords.ts";

interface Edited extends Pick<History, "past" | "future"> {
  readonly story: Story;
  readonly before: Story | null;
  readonly turn: Turn | null;
}

/** Has what is done to the story written down. It comes after `useAutosave`, which tells whose it is. */
export function useEditLog(edited: Edited, autosave: Autosave): EditLog {
  const { story, before, turn } = edited;
  const [edits] = useState(() => {
    const log = new EditLog({ add: autosave.did, mark: autosave.didUndo, wordsFor: changeWords });
    log.know(edited);
    return log;
  });
  useEffect(() => edits.follow({ story, before, turn }), [edits, story, before, turn]);
  useEffect(() => autosave.settleFirst(edits.settle), [autosave, edits]);
  useEffect(() => {
    // The step that could still go on is written down before the page can close, and before autosave
    // keeps the steps with what is written down about them.
    const first = { capture: true };
    document.addEventListener("visibilitychange", edits.settle, first);
    window.addEventListener("pagehide", edits.settle, first);
    return () => {
      document.removeEventListener("visibilitychange", edits.settle, first);
      window.removeEventListener("pagehide", edits.settle, first);
    };
  }, [edits]);
  return edits;
}
