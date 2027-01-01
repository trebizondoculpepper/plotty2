import type { CSSProperties } from "react";
import { tagColor } from "../model/tags.ts";
import type { Color, Tag } from "../model/story.ts";
import { textOn } from "../theme/colors.ts";

interface StampLook {
  /** Which colours of the skin it has, or "own" for those of its tag. */
  readonly "data-look": string;
  readonly style?: CSSProperties & Record<"--own-stamp" | "--own-stamp-text", Color>;
}

/** The six have colours in each skin, until the author gives one of them another. */
export function stampLook(tag: Tag): StampLook {
  if (tag.stamp !== undefined && tag.color === null) return { "data-look": tag.stamp };
  const color = tagColor(tag);
  return {
    "data-look": "own",
    style: { "--own-stamp": color, "--own-stamp-text": textOn(color) },
  };
}
