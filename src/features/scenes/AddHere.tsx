import styles from "./SceneCard.module.css";

/** Adds a scene where the button is. */
export function AddHere({ name, onAdd }: { readonly name: string; readonly onAdd: () => void }) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      className={styles.add}
      onClick={(event) => {
        // The new scene is selected, and not the one that this belongs to.
        event.stopPropagation();
        onAdd();
      }}
    >
      <span aria-hidden="true">+</span>
    </button>
  );
}
