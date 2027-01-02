import styles from "./SceneCard.module.css";
import { Tip } from "../../ui/Tip.tsx";

/** Adds a scene where the button is. */
export function AddHere({ name, onAdd }: { readonly name: string; readonly onAdd: () => void }) {
  return (
    <Tip>
      <button
        type="button"
        aria-label={name}
        className={styles.add}
        onClick={(event) => {
          // The new scene is selected, and not the one that this belongs to.
          event.stopPropagation();
          onAdd();
        }}
      >
        <span aria-hidden="true">+</span>
      </button>
    </Tip>
  );
}
