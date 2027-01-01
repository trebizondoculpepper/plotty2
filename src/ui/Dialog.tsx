import { useLayoutEffect, useId, useRef, type ReactNode } from "react";
import { openDialog } from "./openDialog.ts";
import styles from "./Dialog.module.css";

interface DialogProps {
  readonly title: string;
  /** Also called for Escape, and for a click outside. */
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly buttons: ReactNode;
  /** It holds a view, which has a heading of its own and needs room. */
  readonly holdsView?: boolean;
  /** It needs the room of a view, with the heading of a window. */
  readonly isWide?: boolean;
  /** Something in it isn't saved yet, so a click outside doesn't close it. */
  readonly holdsWork?: boolean;
  /** The id of what a screen reader says when it opens, if the focus goes past that. */
  readonly describedBy?: string;
}

/** A window that needs an answer. It keeps the focus, and gives it back when it closes. */
export function Dialog(props: DialogProps) {
  const { title, onClose, children, buttons, holdsView = false, holdsWork = false } = props;
  const { describedBy, isWide = holdsView } = props;
  const id = useId();
  const name = holdsView ? title : undefined;
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const open = dialog.current;
    if (!open) return undefined;
    const close = openDialog(open);
    // Otherwise the first field or button gets the focus.
    open.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    return close;
  }, []);
  return (
    <dialog
      ref={dialog}
      closedby={holdsWork ? "closerequest" : "any"}
      aria-label={name}
      aria-labelledby={name === undefined ? id : undefined}
      aria-describedby={describedBy}
      data-wide={isWide}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        // React hands on what happens in a dialog inside this one, which closes alone.
        if (event.target === event.currentTarget) onClose();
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
