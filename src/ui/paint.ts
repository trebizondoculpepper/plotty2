import type { CSSProperties } from "react";
import { ideaColor } from "../model/ideas.ts";
import type { Quarter } from "../model/quarters.ts";
import type { Color, Idea } from "../model/story.ts";
import { lineOn } from "../theme/colors.ts";

/** What tells the skin the colour of something. The skin decides how that looks. */
export interface Paint {
  readonly "data-paint"?: "own" | "unplaced" | Quarter;
  readonly style?: CSSProperties & Record<"--own", Color>;
}

/** For something that has a colour only when the author gave it one. */
export function ownPaint(color: Color | null): Paint {
  return color === null ? {} : { "data-paint": "own", style: { "--own": color } };
}

/** For a scene, which has the colour of its place until the author gives it one. */
export function scenePaint(color: Color | null, quarter: Quarter | undefined): Paint {
  return color === null ? { "data-paint": quarter ?? "unplaced" } : ownPaint(color);
}

/** For an idea, which has the colour of its type until the author gives it one. */
export function ideaPaint({ type, color }: Pick<Idea, "type" | "color">) {
  return { "data-idea-type": type, ...ownPaint(ideaColor({ type, color })) };
}

/**
 * For the line or dot of a tag, which is drawn in `currentcolor`. The skin takes the shade that shows
 * on its background.
 */
export function tagLine(color: Color) {
  return {
    "data-tag-line": true,
    style: { "--on-light": lineOn("#ffffff", color), "--on-dark": lineOn("#06080f", color) },
  };
}
