import { useEffect } from "react";
import { keysAreTaken } from "../ui/keys.ts";

interface Steps {
  readonly undo: () => void;
  readonly redo: () => void;
}

/** The keys of Undo and Redo for the whole page. A text that is being written has its own. */
export function useUndoKeys({ undo, redo }: Steps): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || keysAreTaken(event.target)) return;
      const key = event.key.toLowerCase();
      const again = (key === "z" && event.shiftKey) || (key === "y" && !event.shiftKey);
      if (key !== "z" && !again) return;
      event.preventDefault();
      if (again) redo();
      else undo();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);
}
