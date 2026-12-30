import { useId, useState, type ReactNode } from "react";
import { Drawer } from "../../ui/Drawer.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import styles from "./Wheel.module.css";

interface WheelSettingsProps {
  /** What is chosen now, such as "Layout: Book". */
  readonly now: string;
  /** The lists to choose from. */
  readonly children: ReactNode;
  /** Goes to where the guide of the story is chosen, once the options have closed. */
  readonly onGuidance: () => void;
}

/** A gear that opens how the wheel is shown, in a drawer that stays, so that several choices can be tried. */
export function WheelSettings({ now, children, onGuidance }: WheelSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const afterClosing = useAfterClosing(isOpen);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="Wheel settings"
        aria-describedby={id}
        title={`Wheel settings. ${now}`}
        className={styles.gear}
        onClick={() => setIsOpen(true)}
      >
        <span aria-hidden="true">⚙︎</span>
      </button>
      <span id={id} hidden>
        {now}
      </span>
      {isOpen && (
        <Drawer label="Wheel settings" onClose={() => setIsOpen(false)}>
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
        </Drawer>
      )}
    </>
  );
}
