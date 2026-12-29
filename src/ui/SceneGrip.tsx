import styles from "./SceneMoves.module.css";

/** Screen readers don't get it, since the keys do the same. */
export function SceneGrip({ gripRef }: { readonly gripRef: (element: Element | null) => void }) {
  return (
    <span ref={gripRef} aria-hidden="true" title="Drag to move" className={styles.grip}>
      ⠿
    </span>
  );
}
