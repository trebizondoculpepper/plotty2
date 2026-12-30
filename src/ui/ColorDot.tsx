import { colorWords } from "../theme/palettes.ts";
import styles from "./ColorDot.module.css";
import type { Paint } from "./paint.ts";

interface ColorDotProps {
  /** What has the colour. */
  readonly name: string;
  /** The colour that the author gave it, or null. */
  readonly color: string | null;
  readonly paint: Paint;
  readonly isSquare?: boolean;
  readonly onClick: () => void;
}

/** Shows the colour of something, and opens Colours to change it. */
export function ColorDot({ name, color, paint, isSquare = false, onClick }: ColorDotProps) {
  const words = `Colour of ${name}`;
  return (
    <button
      type="button"
      aria-label={words}
      title={color === null ? words : `${words}. ${colorWords(color)}`}
      className={styles.button}
      onClick={onClick}
    >
      <span {...paint} data-square={isSquare} className={styles.dot} />
    </button>
  );
}
