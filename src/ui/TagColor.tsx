import { recolorTag, tagColor } from "../model/tags.ts";
import type { Tag } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { LABELS, nameOfLabel } from "../theme/palettes.ts";
import type { ViewProps } from "../view.ts";
import { ColorPicker } from "./ColorPicker.tsx";
import styles from "./TagColor.module.css";

interface TagColorProps extends Pick<ViewProps, "story" | "change"> {
  readonly tag: Tag;
}

/** The colour of a tag, and the labels to choose another from. */
export function TagColor({ story, change, tag }: TagColorProps) {
  const name =
    tag.color === null ? `${nameOfLabel(tagColor(tag))}, as its type` : nameOfLabel(tag.color);
  return (
    <div>
      <ColorPicker
        name={() => `Colour of ${tag.name}`}
        palette={() => ({
          none: "Colour of its type",
          table: LABELS,
          label: "Colour labels",
          color: tag.color,
        })}
        onPick={(color) => attempt(story, change, (now) => recolorTag(now, tag.id, color))}
      >
        <span aria-hidden="true" className={styles.swatch} style={{ background: tagColor(tag) }} />
        Colour: {name}
      </ColorPicker>
    </div>
  );
}
