import type { Story } from "./story.ts";

/** The guides to the structure of a story. What each one says is in src/guides/. */
export const GUIDE_IDS = [
  "story-circle",
  "heros-journey",
  "story-spine",
  "heroines-journey",
  "three-acts",
  "freytags-pyramid",
  "save-the-cat",
  "seven-points",
  "kishotenketsu",
  "monomyth",
] as const;
export type GuideId = (typeof GUIDE_IDS)[number];

/** Chooses the guide in the hub of the wheel, or none. It changes nothing else in the story. */
export function chooseGuide(story: Story, guide: GuideId | null): Story {
  return guide === story.guide ? story : { ...story, guide };
}
