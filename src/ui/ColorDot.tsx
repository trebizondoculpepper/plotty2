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

/** Only shows the colour. What has it stands beside it in words. */
export function Dot({ paint, isSquare = false }: Pick<ColorDotProps, "paint" | "isSquare">) {
  return <span {...paint} data-square={isSquare} className={styles.dot} />;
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
      <Dot paint={paint} isSquare={isSquare} />
    </button>
  );
}
