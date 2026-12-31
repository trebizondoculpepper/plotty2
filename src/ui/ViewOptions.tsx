import { useRef, type ReactNode } from "react";
import { Drawer } from "./Drawer.tsx";
import { ViewOptionsButton } from "./ViewOptionsButton.tsx";
import { useAfterClosing } from "./useAfterClosing.ts";

interface ViewOptionsProps {
  /** Whose settings they are, such as "Wheel settings". */
  readonly label: string;
  /** What is chosen now, such as "Layout: Book". */
  readonly now: string;
  readonly isOpen: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** What can be chosen. */
  readonly children: ReactNode;
}

/** A gear that opens how a view is shown, in a drawer that stays, so that several choices can be tried. */
export function ViewOptions({ label, now, isOpen, onOpen, onClose, children }: ViewOptionsProps) {
  const gear = useRef<HTMLButtonElement>(null);
  const afterClosing = useAfterClosing(isOpen);
  return (
    <>
      <ViewOptionsButton ref={gear} now={now} isOpen={isOpen} onOpen={onOpen} />
      {isOpen && (
        <Drawer
          label={label}
          onClose={() => {
            // What opened it can be gone by then, such as the link in the hub of the wheel.
            afterClosing(() => {
              if (document.activeElement === document.body) gear.current?.focus();
            });
            onClose();
          }}
        >
          {children}
        </Drawer>
      )}
    </>
  );
}
