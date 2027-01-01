import { STAMPS } from "../model/stampKinds.ts";
import type { Story } from "../model/story.ts";
import { usualTag } from "../model/utilityTags.ts";

/** A story with the six stamps that a new one has. The id of each is its kind, such as "fix". */
export function withSix(story: Story): Story {
  return { ...story, tags: [...story.tags, ...STAMPS.map((kind) => usualTag(kind, kind))] };
}
