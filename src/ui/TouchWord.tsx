import styles from "./TouchWord.module.css";

/**
 * A word beside a sign that is hard to guess, for a finger, which gets no `Tip`. It is a part of the
 * name of the button.
 */
export function TouchWord({ children }: { readonly children: string }) {
  return (
    <span aria-hidden="true" data-touch-word className={styles.word}>
      {children}
    </span>
  );
}
