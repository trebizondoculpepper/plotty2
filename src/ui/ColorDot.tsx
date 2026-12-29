import styles from "./ColorDot.module.css";
import type { Paint } from "./paint.ts";

interface ColorDotProps {
  /** What has the colour. */
  readonly name: string;
  readonly paint: Paint;
  readonly isSquare?: boolean;
  readonly onClick: () => void;
}

/** Shows the colour of something, and opens Colours to change it. */
export function ColorDot({ name, paint, isSquare = false, onClick }: ColorDotProps) {
  return (
    <button
      type="button"
      aria-label={`Colour of ${name}`}
      title={`Colour of ${name}`}
      className={styles.button}
      onClick={onClick}
    >
      <span {...paint} data-square={isSquare} className={styles.dot} />
    </button>
  );
}
