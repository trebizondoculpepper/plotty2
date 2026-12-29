import { storyOrder } from "./sceneOrder.ts";
import type { Chapter, Scene, Story, TagLink } from "./story.ts";

export interface TaggedScene {
  readonly scene: Scene;
  readonly link: TagLink;
  /** Where the scene is, or null when it is unplaced. The number counts from 1. */
  readonly place: { readonly chapter: Chapter; readonly number: number } | null;
}

/** The scenes that have a tag, in story order. */
export function scenesWithTag(story: Story, tagId: string): readonly TaggedScene[] {
  const order = storyOrder(story);
  return order.flatMap((scene) => {
    const link = scene.tags.find(({ tag }) => tag === tagId);
    if (!link) return [];
    const chapter = story.chapters.find(({ id }) => id === scene.chapter);
    const inChapter = order.filter((other) => other.chapter === scene.chapter);
    const place = chapter ? { chapter, number: inChapter.indexOf(scene) + 1 } : null;
    return [{ scene, link, place }];
  });
}
