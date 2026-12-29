import type { IdeaType } from "../../model/story.ts";

export const TYPE_WORDS: readonly (readonly [IdeaType, string])[] = [
  ["place", "Place"],
  ["person", "Person"],
  ["event", "Event"],
  ["object", "Object"],
  ["theme", "Theme"],
];
