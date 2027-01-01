import { useRef, type ReactNode, type RefObject } from "react";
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
  /** The gear, for a view that leads back to it. */
  readonly gear?: RefObject<HTMLButtonElement | null>;
  /** What can be chosen. */
  readonly children: ReactNode;
}

/** A gear that opens how a view is shown, in a drawer that stays, so that several choices can be tried. */
export function ViewOptions(props: ViewOptionsProps) {
  const { label, now, isOpen, onOpen, onClose, children } = props;
  const own = useRef<HTMLButtonElement>(null);
  const gear = props.gear ?? own;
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
