import { storyOrder } from "./sceneOrder.ts";
import type { Chapter, Scene, Story } from "./story.ts";
import { divisionOf } from "./storyKind.ts";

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

/**
 * The place and the title of a scene, such as "Chapter 3, Scene 2 — The ball". Unplaced scenes that
 * would have the same one are counted, as in "Unplaced (2)", so that they can be told apart.
 */
export function sceneHeading(story: Story, scene: Scene): string {
  const heading = plainHeading(story, scene);
  if (placeOf(story, scene)) return heading;
  const places = placesOf(story);
  const title = scene.title.trim();
  const same = story.scenes.filter((each) => !places.has(each.id) && each.title.trim() === title);
  return same.length > 1 ? `${heading} (${same.indexOf(scene) + 1})` : heading;
}

/** Where a scene is without its title, such as "Chapter 3, Scene 2". */
export function sceneWhere(story: Story, scene: Scene): string {
  const place = placeOf(story, scene);
  return place
    ? `${divisionOf(story).One} ${place.chapterNumber}, Scene ${place.number}`
    : "Unplaced";
}

function plainHeading(story: Story, scene: Scene): string {
  const where = sceneWhere(story, scene);
  const title = scene.title.trim();
  return title === "" ? where : `${where} — ${title}`;
}

/** Where a scene is, or null when it is unplaced. */
export function placeOf(story: Story, scene: Scene): ScenePlace | null {
  return placesOf(story).get(scene.id) ?? null;
}
