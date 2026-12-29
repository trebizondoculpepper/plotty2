import { storyOrder } from "./sceneOrder.ts";
import type { Story } from "./story.ts";

/** The part of the ring or of the outer track that a scene takes, in degrees clockwise from the top. */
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

const SLOT = 14;
/** The slots leave a part of the track free, so that its start and end can be told apart. */
const TRACK = 340;

/** Where unplaced scenes wait on the outer track, one after the other from the top. */
export function slots(story: Pick<Story, "chapters" | "scenes">): readonly Wedge[] {
  const unplaced = storyOrder(story).filter(({ chapter }) => chapter === null);
  const width = Math.min(SLOT, TRACK / unplaced.length);
  return unplaced.map(({ id }, i) => ({ scene: id, start: i * width, width }));
}
