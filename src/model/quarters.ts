import { storyOrder } from "./sceneOrder.ts";
import type { Story } from "./story.ts";

const SECTIONS = 8;

/** The number of the colour, from 1 to 4, that a scene has while the author hasn't given it one. */
export type Quarter = 1 | 2 | 3 | 4;

/** The colours of all placed scenes. Each chapter goes through the four from the start. */
export function quarters(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): ReadonlyMap<string, Quarter> {
  const found = new Map<string, Quarter>();
  const order = storyOrder(story);
  for (const chapter of story.chapters) {
    const scenes = order.filter((scene) => scene.chapter === chapter.id);
    let place = 0;
    evenSpread(scenes.length).forEach((count, section) => {
      for (const { id } of scenes.slice(place, place + count)) found.set(id, quarterOf(section));
      place += count;
    });
  }
  return found;
}

/** How many of so many scenes go to each of the eight sections of a circle. */
export function evenSpread(scenes: number): readonly number[] {
  const each = Math.floor(scenes / SECTIONS);
  return Array.from({ length: SECTIONS }, (_, i) => each + (i < scenes % SECTIONS ? 1 : 0));
}

function quarterOf(section: number): Quarter {
  if (section < 2) return 1;
  if (section < 4) return 2;
  return section < 6 ? 3 : 4;
}
