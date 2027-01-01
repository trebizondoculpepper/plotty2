import { useEffect } from "react";
import { keysAreTaken, undoesStory } from "../ui/keys.ts";

interface Steps {
  readonly undo: () => void;
  readonly redo: () => void;
}

/** The keys of Undo and Redo for the whole page. A text that is being written has its own. */
export function useUndoKeys({ undo, redo }: Steps): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      if (keysAreTaken(event.target) && !undoesStory(event.target)) return;
      const key = event.key.toLowerCase();
      const again = (key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey);
      if (key !== "z" && !again) return;
      event.preventDefault();
      if (again) redo();
      else undo();
    }
    // First, since a text would take its own steps back.
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [undo, redo]);
}
