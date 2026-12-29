import { useId, useState } from "react";
import { labelOf, recolorTag } from "../model/tags.ts";
import type { Color, Tag } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { LABELS } from "../theme/palettes.ts";
import type { ViewProps } from "../view.ts";
import { Palette } from "./Palette.tsx";
import styles from "./TagColor.module.css";

interface TagColorProps extends Pick<ViewProps, "story" | "change"> {
  readonly tag: Tag;
}

/** The colour of a tag, and the labels to choose another from. */
export function TagColor({ story, change, tag }: TagColorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const label = labelOf(tag);
  const name =
    label === null
      ? "automatic"
      : (LABELS.colors.find(({ color }) => color === label)?.name ?? "another one");
  const pick = (color: Color | null) =>
    void attempt(story, change, (now) => recolorTag(now, tag.id, color));
  return (
    <div className={styles.color}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span aria-hidden="true" className={styles.swatch} style={{ background: tag.color }} />
        Colour: {name}
      </button>
      {isOpen && (
        <div id={id}>
          <Palette
            none="Automatic colour"
            table={LABELS}
            label="Colour labels"
            color={label}
            isOff={false}
            onPick={pick}
          />
        </div>
      )}
    </div>
  );
}
