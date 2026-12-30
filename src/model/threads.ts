import { placedIn } from "./placement.ts";
import { storyOrder } from "./sceneOrder.ts";
import type { Scene, Story, Tag, TagLink } from "./story.ts";

/** A scene of a thread, with what the tag does there. */
export interface ThreadScene {
  readonly scene: Scene;
  readonly link: TagLink;
  /** "Introduced", "Step 1", "Last seen" or "Unplaced". */
  readonly name: string;
}

/** A tag over time. */
export interface Thread {
  readonly tag: Tag;
  /** In story order, so that the unplaced ones come last. */
  readonly scenes: readonly ThreadScene[];
  /** How many placed scenes follow the last one with the tag. */
  readonly goneFor: number;
  /** The place of its first scene in story order, or infinity without one. */
  readonly start: number;
  /** The place of the last placed scene, or null without one. */
  readonly end: number | null;
}

/**
 * The threads of all tags, also of those that no scene has, in the order of the library. A thread
 * says where a tag is present, and never that it has ended.
 */
export function threads(story: Story): readonly Thread[] {
  const order = storyOrder(story);
  const placed = order.filter(placedIn(story)).length;
  const found = new Map<string, { readonly at: number; readonly link: TagLink }[]>();
  order.forEach(({ tags }, at) => {
    for (const link of tags) {
      const places = found.get(link.tag);
      if (places) places.push({ at, link });
      else found.set(link.tag, [{ at, link }]);
    }
  });
  return story.tags.map((tag) => {
    const places = found.get(tag.id) ?? [];
    const last = places.filter(({ at }) => at < placed).length - 1;
    const end = last < 0 ? null : places[last].at;
    return {
      tag,
      scenes: places.map(({ at, link }, i) => ({ scene: order[at], link, name: nameOf(i, last) })),
      goneFor: end === null ? 0 : placed - 1 - end,
      start: places.length === 0 ? Infinity : places[0].at,
      end,
    };
  });
}

/** The name of a place in a thread, from its number and that of the last placed scene. */
function nameOf(i: number, last: number): string {
  if (i > last) return "Unplaced";
  if (i === 0) return "Introduced";
  return i === last ? "Last seen" : `Step ${i}`;
}
