import { useRef, type ReactNode } from "react";
import { Drawer } from "../../ui/Drawer.tsx";
import { ViewOptionsButton } from "../../ui/ViewOptionsButton.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import styles from "./Wheel.module.css";

interface WheelSettingsProps {
  /** What is chosen now, such as "Layout: Book". */
  readonly now: string;
  readonly isOpen: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** The lists to choose from. */
  readonly children: ReactNode;
}

/** A gear that opens how the wheel is shown, in a drawer that stays, so that several choices can be tried. */
export function WheelSettings({ now, isOpen, onOpen, onClose, children }: WheelSettingsProps) {
  const gear = useRef<HTMLButtonElement>(null);
  const afterClosing = useAfterClosing(isOpen);
  return (
    <>
      <ViewOptionsButton ref={gear} now={now} isOpen={isOpen} onOpen={onOpen} />
      {isOpen && (
        <Drawer
          label="Wheel settings"
          onClose={() => {
            // The link in the hub that opened it is gone once a guide is chosen.
            afterClosing(() => {
              if (document.activeElement === document.body) gear.current?.focus();
            });
            onClose();
          }}
        >
          <div className={styles.options}>{children}</div>
        </Drawer>
      )}
    </>
  );
}
