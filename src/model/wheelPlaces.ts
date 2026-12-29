import { storyOrder } from "./sceneOrder.ts";
import type { Story } from "./story.ts";

/** The part of the circle that a scene takes, in degrees clockwise from the top. */
export interface Wedge {
  readonly scene: string;
  readonly start: number;
  readonly width: number;
}

/** The circle, divided equally among the placed scenes in story order. */
export function wedges(story: Pick<Story, "chapters" | "scenes">): readonly Wedge[] {
  const placed = storyOrder(story).filter(({ chapter }) => chapter !== null);
  const width = 360 / placed.length;
  return placed.map(({ id }, i) => ({ scene: id, start: (i * 360) / placed.length, width }));
}
