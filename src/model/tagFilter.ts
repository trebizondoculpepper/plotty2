import { hasStamp } from "./stampLinks.ts";
import type { StampKind } from "./stamps.ts";
import type { Color, Scene, Story, Tag } from "./story.ts";

/** What the author narrows the scenes down to. It never changes the story. */
export interface TagFilter {
  /** Null while every scene is as it was. */
  readonly tag: Tag | null;
  /** The kind of stamp that scenes must have as well. */
  readonly stamp: StampKind | null;
  /** The colour that the author must have given them as well. */
  readonly color: Color | null;
  /** The ids of the scenes that it leaves out. They fade, and can still be used. */
  readonly faded: ReadonlySet<string>;
}

/** The filter by a tag, which can be gone by now, by a stamp and by a colour of their own. */
export function filterBy(
  { tags, scenes }: Story,
  tagId: string | null,
  stamp: StampKind | null = null,
  color: Color | null = null,
): TagFilter {
  const tag = tags.find(({ id }) => id === tagId) ?? null;
  const left = scenes.filter(
    (scene) =>
      (tag && !hasTag(scene, tag.id)) ||
      (stamp && !hasStamp({ tags }, scene, stamp)) ||
      (color && scene.color !== color),
  );
  return { tag, stamp, color, faded: new Set(left.map(({ id }) => id)) };
}

export function hasTag({ tags }: Pick<Scene, "tags">, tagId: string): boolean {
  return tags.some(({ tag }) => tag === tagId);
}
