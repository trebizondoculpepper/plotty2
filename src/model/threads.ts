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
}

/**
 * The threads of all tags that a scene has, by where each is introduced. Those without a placed
 * scene come last. A thread says where a tag is present, and never that it has ended.
 */
export function threads(story: Story): readonly Thread[] {
  const order = storyOrder(story);
  const placed = order.filter(({ chapter }) => chapter !== null).length;
  const found = new Map<string, { readonly at: number; readonly link: TagLink }[]>();
  order.forEach(({ tags }, at) => {
    for (const link of tags) {
      const places = found.get(link.tag);
      if (places) places.push({ at, link });
      else found.set(link.tag, [{ at, link }]);
    }
  });
  return story.tags
    .flatMap((tag) => {
      const places = found.get(tag.id);
      if (!places) return [];
      const last = places.filter(({ at }) => at < placed).length - 1;
      const thread: Thread = {
        tag,
        scenes: places.map(({ at, link }, i) => ({
          scene: order[at],
          link,
          name: nameOf(i, last),
        })),
        goneFor: last < 0 ? 0 : placed - 1 - places[last].at,
      };
      return [{ thread, start: places[0].at }];
    })
    .sort((a, b) => a.start - b.start)
    .map(({ thread }) => thread);
}

/** The name of a place in a thread, from its number and that of the last placed scene. */
function nameOf(i: number, last: number): string {
  if (i > last) return "Unplaced";
  if (i === 0) return "Introduced";
  return i === last ? "Last seen" : `Step ${i}`;
}
