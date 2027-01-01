import { colorWords } from "../theme/palettes.ts";
import styles from "./ColorDot.module.css";
import type { Paint } from "./paint.ts";
import { PartColor, type PartColorProps } from "./PartColor.tsx";

interface DotProps {
  readonly paint: Paint;
  readonly isSquare?: boolean;
}

interface ColorDotProps extends DotProps, Pick<PartColorProps, "story" | "change" | "part"> {
  /** What has the colour. */
  readonly id: string;
  /** What the button calls it. */
  readonly name: string;
  /** The colour that the author gave it, or null. */
  readonly color: string | null;
}

/** Only shows the colour. What has it stands beside it in words. */
export function Dot({ paint, isSquare = false }: DotProps) {
  return <span {...paint} data-square={isSquare} className={styles.dot} />;
}

/** Shows the colour of something, and opens the colours to change it and nothing else. */
export function ColorDot({ id, name, color, paint, isSquare, ...rest }: ColorDotProps) {
  const words = `Colour of ${name}`;
  return (
    <PartColor
      {...rest}
      ids={[id]}
      label={words}
      title={color === null ? words : `${words}. ${colorWords(color)}`}
      className={styles.button}
    >
      <Dot paint={paint} isSquare={isSquare} />
    </PartColor>
  );
}
