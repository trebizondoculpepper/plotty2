import { useState, type ReactNode } from "react";
import { Drawer } from "../../ui/Drawer.tsx";
import { ViewOptionsButton } from "../../ui/ViewOptionsButton.tsx";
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
  const afterClosing = useAfterClosing(isOpen);
  return (
    <>
      <ViewOptionsButton now={now} isOpen={isOpen} onOpen={() => setIsOpen(true)} />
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
