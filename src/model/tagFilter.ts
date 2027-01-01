import { stampTag } from "./stamps.ts";
import type { Color, Scene, Story, Tag } from "./story.ts";

/** What the author narrows the scenes down to. It never changes the story. */
export interface TagFilter {
  /** Null while every scene is as it was. */
  readonly tag: Tag | null;
  /** The stamp that scenes must have as well. */
  readonly stamp: Tag | null;
  /** The colour that the author must have given them as well. */
  readonly color: Color | null;
  /** The ids of the scenes that it leaves out. They fade, and can still be used. */
  readonly faded: ReadonlySet<string>;
}

/** The filter by a tag and by a stamp, which can be gone by now, and by a colour of their own. */
export function filterBy(
  story: Story,
  tagId: string | null,
  stampId: string | null = null,
  color: Color | null = null,
): TagFilter {
  const tag = story.tags.find(({ id }) => id === tagId) ?? null;
  const stamp = stampTag(story, stampId);
  const left = story.scenes.filter(
    (scene) =>
      (tag && !hasTag(scene, tag.id)) ||
      (stamp && !hasTag(scene, stamp.id)) ||
      (color && scene.color !== color),
  );
  return { tag, stamp, color, faded: new Set(left.map(({ id }) => id)) };
}

export function hasTag({ tags }: Pick<Scene, "tags">, tagId: string): boolean {
  return tags.some(({ tag }) => tag === tagId);
}
