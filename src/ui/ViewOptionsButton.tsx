import { useId, type Ref } from "react";
import styles from "./ViewOptionsButton.module.css";

const TEETH = 8;
const MIDDLE = 12;

/** A point of the gear, by its angle in teeth and how far it is from the middle. */
function corner(tooth: number, far: number): string {
  const angle = (tooth * 2 * Math.PI) / TEETH;
  const [x, y] = [MIDDLE + far * Math.sin(angle), MIDDLE - far * Math.cos(angle)];
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** The outline: each tooth is narrower at its end, and there is as much space between two. */
const OUTLINE = Array.from({ length: TEETH }, (_, tooth) =>
  [
    corner(tooth - 0.27, 7),
    corner(tooth - 0.15, 10),
    corner(tooth + 0.15, 10),
    corner(tooth + 0.27, 7),
  ].join("L"),
).join("L");

interface ViewOptionsButtonProps {
  /** What is chosen now, such as "Layout: Book". */
  readonly now: string;
  readonly isOpen: boolean;
  readonly onOpen: () => void;
  readonly ref?: Ref<HTMLButtonElement>;
}

/** The gear at the top right of a view that opens how the view is shown. Every view uses this one. */
export function ViewOptionsButton({ now, isOpen, onOpen, ref }: ViewOptionsButtonProps) {
  const id = useId();
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="View options"
        aria-describedby={id}
        title={`View options. ${now}`}
        className={styles.button}
        onClick={({ currentTarget }) => {
          // Safari doesn't focus a button that is clicked, and the drawer gives the focus back.
          currentTarget.focus();
          onOpen();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={`M${OUTLINE}Z`} />
          <circle cx={MIDDLE} cy={MIDDLE} r="3" />
        </svg>
      </button>
      <span id={id} hidden>
        {now}
      </span>
    </>
  );
}
