import { useEffect, useState } from "react";
import type { Story } from "../model/story.ts";
import type { Autosave } from "../state/autosave.ts";
import { EditLog } from "../state/editLog.ts";
import type { Turn } from "../state/useStory.ts";
import { changeWords } from "../ui/changeWords.ts";

interface Edited {
  readonly story: Story;
  readonly before: Story | null;
  readonly turn: Turn | null;
}

/** Has what is done to the story written down. It comes after `useAutosave`, which tells whose it is. */
export function useEditLog({ story, before, turn }: Edited, autosave: Autosave): EditLog {
  const [edits] = useState(
    () => new EditLog({ add: autosave.did, mark: autosave.didUndo, wordsFor: changeWords }),
  );
  useEffect(() => edits.follow({ story, before, turn }), [edits, story, before, turn]);
  useEffect(() => {
    // The step that could still go on is written down before the page can close.
    document.addEventListener("visibilitychange", edits.settle);
    window.addEventListener("pagehide", edits.settle);
    return () => {
      document.removeEventListener("visibilitychange", edits.settle);
      window.removeEventListener("pagehide", edits.settle);
    };
  }, [edits]);
  return edits;
}
