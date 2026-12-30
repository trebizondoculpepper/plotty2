import { placedIn } from "./placement.ts";
import type { Story, Tag } from "./story.ts";

export interface FrequentCharacter {
  readonly tag: Tag;
  /** The placed scenes that it is in, however weakly. */
  readonly scenes: number;
  /** From 1. Those in as many scenes share one, and the next has the number after all of them. */
  readonly rank: number;
}

/** The characters in most placed scenes. Everyone who shares the last rank is there too. */
export function frequentCharacters(
  { chapters, scenes, tags }: Story,
  most: number,
): readonly FrequentCharacter[] {
  const many = new Map<string, number>();
  for (const scene of scenes.filter(placedIn({ chapters }))) {
    for (const id of new Set(scene.tags.map(({ tag }) => tag))) {
      many.set(id, (many.get(id) ?? 0) + 1);
    }
  }
  const all = tags
    .filter(({ id, type }) => type === "character" && many.has(id))
    .map((tag) => ({ tag, scenes: many.get(tag.id) ?? 0 }))
    .sort((a, b) => b.scenes - a.scenes || a.tag.name.localeCompare(b.tag.name));
  return all
    .map((each) => ({ ...each, rank: all.findIndex((one) => one.scenes === each.scenes) + 1 }))
    .filter(({ rank }) => rank <= most);
}
