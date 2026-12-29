import { GRIP } from "./dragging.ts";
import styles from "./SceneMoves.module.css";

interface SceneGripProps {
  /** Without it, the whole scene can be dragged with a mouse. */
  readonly gripRef?: (element: Element | null) => void;
}

/** Screen readers don't get it, since the keys do the same. */
export function SceneGrip({ gripRef }: SceneGripProps) {
  return (
    <span {...GRIP} ref={gripRef} aria-hidden="true" title="Drag to move" className={styles.grip}>
      ⠿
    </span>
  );
}
