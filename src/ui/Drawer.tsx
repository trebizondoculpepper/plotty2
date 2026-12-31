import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Dialog.module.css";

interface DrawerProps {
  readonly label: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/**
 * The settings of a view, at the right of the page. Each choice counts at once. The page behind it
 * can't be used until it is closed. It keeps the focus, and gives it back.
 */
export function Drawer({ label, onClose, children }: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const open = dialog.current;
    open?.showModal();
    open?.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    // Closing gives the focus back, and only works while the drawer is still on the page.
    return () => open?.close();
  }, []);

  function onKeyDown(event: KeyboardEvent) {
    // What is open inside it closes first, and says so.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    onClose();
  }

  return (
    // The keys are those of what is in it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      closedby="any"
      aria-label={label}
      className={`${styles.dialog} ${styles.drawer}`}
      onKeyDown={onKeyDown}
      // The "back" of a phone, or a click beside it.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header data-part="caption" className={styles.caption}>
        <h2>{label}</h2>
        <button type="button" aria-label={`Close ${label}`} onClick={onClose}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
