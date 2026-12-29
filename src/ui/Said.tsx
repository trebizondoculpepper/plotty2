import styles from "./Said.module.css";

/** A message for screen readers only. It must be on the page before it has words. */
export function Said({ children }: { readonly children: string }) {
  return <output className={styles.said}>{children}</output>;
}
