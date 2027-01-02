import { GRIP } from "./dragging.ts";
import styles from "./SceneMoves.module.css";
import { Tip } from "./Tip.tsx";

interface SceneGripProps {
  /** Without it, the whole scene can be dragged with a mouse. */
  readonly gripRef?: (element: Element | null) => void;
}

interface MoveButtonProps {
  readonly title: string;
  readonly onMove: () => void;
}

/** A grip that also opens the choice of a place, for a list where that has no other button. */
export function MoveButton({ title, onMove }: MoveButtonProps) {
  return (
    <Tip more="You can also drag it">
      <button
        {...GRIP}
        type="button"
        aria-label={`Move ${title} to…`}
        className={`${styles.grip} ${styles.button}`}
        onClick={onMove}
      >
        ⠿
      </button>
    </Tip>
  );
}

/** Screen readers don't get it, since the keys do the same. */
export function SceneGrip({ gripRef }: SceneGripProps) {
  return (
    <span {...GRIP} ref={gripRef} aria-hidden="true" title="Drag to move" className={styles.grip}>
      ⠿
    </span>
  );
}
