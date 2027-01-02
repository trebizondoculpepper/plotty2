import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { openDialog } from "./openDialog.ts";
import styles from "./Dialog.module.css";
import { Tip } from "./Tip.tsx";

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
    if (!open) return undefined;
    const close = openDialog(open);
    open.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    return close;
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
        <Tip>
          <button type="button" aria-label={`Close ${label}`} onClick={onClose}>
            ×
          </button>
        </Tip>
      </header>
      {children}
    </dialog>
  );
}
