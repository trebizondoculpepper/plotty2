import { storyOrder } from "./sceneOrder.ts";
import { placesOf, type ScenePlace } from "./scenePlace.ts";
import type { Scene, Story, TagLink } from "./story.ts";

export interface TaggedScene {
  readonly scene: Scene;
  readonly link: TagLink;
  /** Null when the scene is unplaced. */
  readonly place: ScenePlace | null;
}

/** The scenes that have a tag, in story order. */
export function scenesWithTag(story: Story, tagId: string): readonly TaggedScene[] {
  const places = placesOf(story);
  return storyOrder(story).flatMap((scene) => {
    const link = scene.tags.find(({ tag }) => tag === tagId);
    if (!link) return [];
    return [{ scene, link, place: places.get(scene.id) ?? null }];
  });
}
