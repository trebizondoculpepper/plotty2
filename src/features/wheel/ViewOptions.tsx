import { useId, useRef, useState, type ReactNode } from "react";
import { Popover } from "react-aria-components/Popover";
import menu from "../../ui/SceneMenu.module.css";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import styles from "./Wheel.module.css";

interface ViewOptionsProps {
  /** What is chosen now, such as "Layout: Book". */
  readonly now: string;
  /** The lists to choose from. */
  readonly children: ReactNode;
  /** Goes to where the guide of the story is chosen, once the options have closed. */
  readonly onGuidance: () => void;
}

/** A gear that opens how the wheel is shown. It stays open, so that several choices can be tried. */
export function ViewOptions({ now, children, onGuidance }: ViewOptionsProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const afterClosing = useAfterClosing(isOpen);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="View options"
        aria-describedby={id}
        title={`View options. ${now}`}
        className={styles.gear}
        onClick={() => setIsOpen(true)}
      >
        <span aria-hidden="true">⚙︎</span>
      </button>
      <span id={id} hidden>
        {now}
      </span>
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={button}
        placement="bottom start"
        aria-label="View options"
        className={menu.popover}
      >
        <div className={styles.options}>
          {children}
          <button
            type="button"
            onClick={() => {
              afterClosing(onGuidance);
              setIsOpen(false);
            }}
          >
            Story structure guidance…
          </button>
        </div>
      </Popover>
    </>
  );
}
