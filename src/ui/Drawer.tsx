import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Dialog.module.css";

interface DrawerProps {
  /** What kind of window it is, such as "Chapter Inspector". */
  readonly label: string;
  /** What it is about, if there can be more than one of its kind. */
  readonly title?: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
  /** What stands at its end. Without any, each choice counts at once. */
  readonly buttons?: ReactNode;
  /** Something in it isn't saved yet, so closing it asks first. */
  readonly holdsWork?: boolean;
}

/**
 * The Inspector of one thing, or the settings of a view, at the right of the page. The page behind it can't be used until it is
 * closed. It keeps the focus, and gives it back.
 */
export function Drawer(props: DrawerProps) {
  const { label, title, onClose, children, buttons, holdsWork = false } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const [isAsking, setIsAsking] = useState(false);
  const back = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const open = dialog.current;
    open?.showModal();
    open?.querySelector<HTMLElement>("[data-focus-first]")?.focus();
    // Closing gives the focus back, and only works while the drawer is still on the page.
    return () => open?.close();
  }, []);

  useLayoutEffect(() => {
    if (!isAsking) back.current?.focus();
  }, [isAsking]);

  function askOrClose() {
    if (!holdsWork) return onClose();
    if (!isAsking && document.activeElement instanceof HTMLElement) {
      back.current = document.activeElement;
    }
    setIsAsking(true);
  }

  function onKeyDown(event: KeyboardEvent) {
    // What is open inside it closes first, and says so.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    // Otherwise the browser closes it without asking when the key is pressed twice.
    event.preventDefault();
    if (isAsking) setIsAsking(false);
    else askOrClose();
  }

  return (
    // The keys are those of what is in it.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={dialog}
      closedby={holdsWork ? "closerequest" : "any"}
      aria-label={title === undefined ? label : `${label}: ${title}`}
      className={`${styles.dialog} ${styles.drawer}`}
      onKeyDown={onKeyDown}
      // The "back" of a phone, or a click beside it.
      onCancel={(event) => {
        event.preventDefault();
        askOrClose();
      }}
    >
      <header data-part="caption" className={styles.caption}>
        <h2>{title ?? label}</h2>
        <button type="button" aria-label={`Close ${label}`} onClick={askOrClose}>
          ×
        </button>
      </header>
      {children}
      {/* They stay, so that one of them can have the focus back. */}
      {buttons !== undefined && (
        <div hidden={isAsking} data-part="buttons" className={styles.buttons}>
          {buttons}
        </div>
      )}
      {isAsking && (
        <div data-part="buttons" className={styles.buttons}>
          <p role="alert">Some changes aren’t saved.</p>
          <button ref={focusOn} type="button" onClick={() => setIsAsking(false)}>
            Keep editing
          </button>
          <button type="button" onClick={onClose}>
            Discard changes
          </button>
        </div>
      )}
    </dialog>
  );
}

function focusOn(button: HTMLButtonElement | null) {
  button?.focus();
}
