import type { IdeaType } from "../model/story.ts";

/** What ideas were called before they shared their types with tags, and what each is now. */
export const OLD_IDEA_TYPES: ReadonlyMap<string, IdeaType> = new Map([
  ["place", "location"],
  ["person", "character"],
  ["object", "thing"],
]);
