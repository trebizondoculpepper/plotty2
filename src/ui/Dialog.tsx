import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import styles from "./Dialog.module.css";

interface DialogProps {
  /** What kind of window it is, which a screen reader says before the title. */
  readonly label?: string;
  readonly title: string;
  /** Also called for Escape, and for a click outside. */
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly buttons: ReactNode;
  /** It holds a view, which has a heading of its own and needs room. */
  readonly holdsView?: boolean;
  /** Something in it isn't saved yet, so a click outside doesn't close it. */
  readonly holdsWork?: boolean;
}

/** A window that needs an answer. It keeps the focus, and gives it back when it closes. */
export function Dialog(props: DialogProps) {
  const { label, title, onClose, children, buttons, holdsView = false, holdsWork = false } = props;
  const id = useId();
  const own = holdsView ? title : undefined;
  const name = label === undefined ? own : `${label}: ${title}`;
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const open = dialog.current;
    open?.showModal();
    // Otherwise the first field or button gets the focus.
    open?.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    // Closing gives the focus back, and only works while the window is still on the page.
    return () => open?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      closedby={holdsWork ? "closerequest" : "any"}
      aria-label={name}
      aria-labelledby={name === undefined ? id : undefined}
      data-wide={holdsView}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {!holdsView && (
        <h2 id={id} data-part="caption">
          {title}
        </h2>
      )}
      {children}
      <div data-part="buttons" className={styles.buttons}>
        {buttons}
      </div>
    </dialog>
  );
}
