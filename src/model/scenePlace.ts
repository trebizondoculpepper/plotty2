import { storyOrder } from "./sceneOrder.ts";
import type { Chapter, Scene, Story } from "./story.ts";

export interface ScenePlace {
  readonly chapter: Chapter;
  /** Which chapter of the story it is, from 1. */
  readonly chapterNumber: number;
  /** Which scene of its chapter it is, from 1. */
  readonly number: number;
}

/** Where every placed scene is, by its id. */
export function placesOf(story: Story): ReadonlyMap<string, ScenePlace> {
  const chapters = new Map(story.chapters.map((chapter, i) => [chapter.id, { chapter, i }]));
  const counts = new Map<string, number>();
  const places = new Map<string, ScenePlace>();
  for (const { id, chapter } of storyOrder(story)) {
    const found = chapter === null ? undefined : chapters.get(chapter);
    if (!found) continue;
    const number = (counts.get(found.chapter.id) ?? 0) + 1;
    counts.set(found.chapter.id, number);
    places.set(id, { chapter: found.chapter, chapterNumber: found.i + 1, number });
  }
  return places;
}

/** Where a scene is, or null when it is unplaced. */
export function placeOf(story: Story, scene: Scene): ScenePlace | null {
  return placesOf(story).get(scene.id) ?? null;
}
