import { placedIn } from "./placement.ts";
import { isUsed } from "./ideas.ts";
import { writtenWords } from "./sceneSizes.ts";
import type { Story } from "./story.ts";
import { TAG_TYPES, type TagType } from "./tagTypes.ts";

/** How much of everything a story has. */
export interface Statistics {
  readonly chapters: number;
  readonly placed: number;
  readonly unplaced: number;
  /** In the main texts of all scenes, placed or not. */
  readonly words: number;
  readonly tags: number;
  /** In the order of the types. Without those that no tag has, apart from the two most common. */
  readonly tagTypes: readonly { readonly type: TagType; readonly tags: number }[];
  readonly usedIdeas: number;
  readonly unusedIdeas: number;
}

const ALWAYS: ReadonlySet<string> = new Set(["character", "location"]);

export function statisticsOf({ chapters, scenes, tags, ideas }: Story): Statistics {
  const placed = scenes.filter(placedIn({ chapters })).length;
  const active = ideas.filter(({ where }) => where === "board");
  const usedIdeas = active.filter(isUsed).length;
  return {
    chapters: chapters.length,
    placed,
    unplaced: scenes.length - placed,
    words: scenes.reduce((sum, scene) => sum + writtenWords(scene), 0),
    tags: tags.length,
    tagTypes: TAG_TYPES.map((type) => ({
      type,
      tags: tags.filter((tag) => tag.type === type.id).length,
    })).filter(({ type, tags: many }) => many > 0 || ALWAYS.has(type.id)),
    usedIdeas,
    unusedIdeas: active.length - usedIdeas,
  };
}
