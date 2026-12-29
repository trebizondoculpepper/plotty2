import { useEffect } from "react";
import { keysAreTaken } from "../ui/keys.ts";
import styles from "./UndoButtons.module.css";

interface UndoButtonsProps {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly undo: () => void;
  readonly redo: () => void;
}

/** The buttons, and their keys for the whole page. */
export function UndoButtons({ canUndo, canRedo, undo, redo }: UndoButtonsProps) {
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

  // A button that is off keeps the focus, so that the keyboard doesn't lose its place.
  return (
    <div className={styles.buttons}>
      <button type="button" aria-disabled={!canUndo} onClick={undo}>
        <span aria-hidden="true">↶ </span>Undo
      </button>
      <button type="button" aria-disabled={!canRedo} onClick={redo}>
        <span aria-hidden="true">↷ </span>Redo
      </button>
    </div>
  );
}
