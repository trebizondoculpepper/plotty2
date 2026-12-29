import { useId, useSyncExternalStore, type MouseEvent } from "react";
import { closeTip, isTipOpen, onTipsChange, type TipName } from "../state/tips.ts";
import styles from "./Tip.module.css";

interface TipProps {
  readonly name: TipName;
  /** The words. */
  readonly children: string;
}

const CONTROLS = "button, a[href], input, select, textarea, [tabindex='0']";

/** Explains something, until the author has closed it once on this device. */
export function Tip({ name, children }: TipProps) {
  const id = useId();
  const isOpen = useSyncExternalStore(onTipsChange, () => isTipOpen(name));
  if (!isOpen) return null;

  function close({ detail, currentTarget }: MouseEvent<HTMLButtonElement>) {
    // The button goes, so with the keyboard the focus goes on to what comes next.
    if (detail === 0) {
      const all = [...document.querySelectorAll<HTMLElement | SVGElement>(CONTROLS)];
      const at = all.indexOf(currentTarget);
      const others = [...all.slice(at + 1), ...all.slice(0, at).toReversed()];
      others.find((control) => {
        control.focus();
        return document.activeElement === control;
      });
    }
    closeTip(name);
  }

  return (
    <div role="note" className={styles.tip}>
      <p id={id} className={styles.words}>
        {children}
      </p>
      <button type="button" aria-describedby={id} onClick={close}>
        Got it
      </button>
    </div>
  );
}
