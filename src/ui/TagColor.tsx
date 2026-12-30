import { useId, useState } from "react";
import { recolorTag, tagColor } from "../model/tags.ts";
import type { Color, Tag } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { LABELS, nameOfLabel } from "../theme/palettes.ts";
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
  const name =
    tag.color === null ? `${nameOfLabel(tagColor(tag))}, as its type` : nameOfLabel(tag.color);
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
        <span aria-hidden="true" className={styles.swatch} style={{ background: tagColor(tag) }} />
        Colour: {name}
      </button>
      {isOpen && (
        <div id={id}>
          <Palette
            none="Colour of its type"
            table={LABELS}
            label="Colour labels"
            color={tag.color}
            isOff={false}
            onPick={pick}
          />
        </div>
      )}
    </div>
  );
}
