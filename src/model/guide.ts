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

/** A word of a guide: which of its stages, or of its broader concepts, from 0. */
export interface GuidePlace {
  readonly layer: "stages" | "concepts";
  readonly at: number;
}

/** What tells the advice about one word of a guide from all others. It is in no story. */
export const adviceId = (guide: GuideId, { layer, at }: GuidePlace) => `${guide}/${layer}/${at}`;

export function readAdvice(id: string): (GuidePlace & { readonly guide: GuideId }) | null {
  const [name, layer, at] = id.split("/");
  const guide = GUIDE_IDS.find((each) => each === name);
  if (!guide || (layer !== "stages" && layer !== "concepts")) return null;
  return { guide, layer, at: Number(at) };
}
