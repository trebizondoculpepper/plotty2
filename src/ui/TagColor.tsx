import { useId } from "react";
import type { Color } from "../model/story.ts";
import { TAG_COLORS } from "../model/tags.ts";
import { STRONG_TAG_COLORS } from "../theme/palettes.ts";
import styles from "./TagColor.module.css";

const PALE_NAMES = ["Pale blue", "Pale green", "Pale pink", "Pale yellow", "Pale grey", "Peach"];
const CHOICES = [
  ...TAG_COLORS.map((color, i) => ({ name: PALE_NAMES[i], color })),
  ...STRONG_TAG_COLORS,
];

interface TagColorProps {
  readonly color: Color;
  readonly onChange: (color: Color) => void;
}

/** The tag colours, or any other. */
export function TagColor({ color, onChange }: TagColorProps) {
  // The library can be open over the window of a tag.
  const group = useId();
  return (
    <fieldset className={styles.colors}>
      <legend>Colour</legend>
      {CHOICES.map((choice) => (
        <label
          key={choice.color}
          className={styles.color}
          style={{ background: choice.color }}
          title={choice.name}
        >
          <input
            type="radio"
            name={group}
            aria-label={choice.name}
            checked={choice.color === color}
            onChange={() => onChange(choice.color)}
          />
        </label>
      ))}
      <label>
        Any other{" "}
        <input
          type="color"
          value={color}
          onChange={({ target }) => {
            const { value } = target;
            if (isColor(value)) onChange(value);
          }}
        />
      </label>
    </fieldset>
  );
}

function isColor(value: string): value is Color {
  return /^#[0-9a-f]{6}$/.test(value);
}
