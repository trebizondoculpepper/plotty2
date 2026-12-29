import type { ChapterSpot } from "../model/chapters.ts";
import type { SceneSpot } from "../model/sceneOrder.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import type { Scene, Story } from "../model/story.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";

/** Marks what scenes can be dropped on: another scene. */
export const dropScene = (id: string) => ({ "data-drop-scene": id });

/** The same for the rest of a chapter, or of the unplaced scenes. */
export const dropEnd = (chapter: string | null) => ({ "data-drop-end": chapter ?? "" });

/** Where scenes land that are dropped at a point. On the top half of a scene they come before it. */
export function spotUnder(x: number, y: number): SceneSpot | null {
  const place = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>("[data-drop-scene], [data-drop-end]");
  if (!place) return null;
  const { dropScene: id, dropEnd: chapter } = place.dataset;
  if (id === undefined) return { endOf: chapter || null };
  const { top, height } = place.getBoundingClientRect();
  return y < top + height / 2 ? { before: id } : { after: id };
}

/** Where a chapter lands that is dropped at a point. On the left half of another it comes before it. */
export function chapterSpotUnder(x: number, y: number): ChapterSpot | null {
  const place = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-chapter]");
  const id = place?.dataset.dropChapter;
  if (!place || id === undefined) return null;
  const { left, width } = place.getBoundingClientRect();
  return x < left + width / 2 ? { before: id } : { after: id };
}

/** A scene that is selected takes the others along. Another moves alone. */
export function movingWith(id: string, selected: readonly string[]): readonly string[] {
  return selected.includes(id) ? selected : [id];
}

/** What a screen reader says after a move, which others can see. */
export function moveWords(before: Story, after: Story, ids: readonly string[]): string {
  if (before === after) return "Nothing moved.";
  const moved = after.scenes.filter(({ id }) => ids.includes(id));
  if (moved.length !== 1) return `${moved.length} scenes moved.`;
  return `${sceneTitle(moved[0])} moved: ${placeWords(after, moved[0])}.`;
}

/** What a screen reader says after adding a scene. */
export function addWords(story: Story, scene: Scene): string {
  return `${sceneTitle(scene)} added: ${placeWords(story, scene)}.`;
}

/** "2 of 3 in Arrival". */
function placeWords(story: Story, scene: Scene): string {
  const beside = storyOrder(story).filter(({ chapter }) => chapter === scene.chapter);
  const chapter = story.chapters.find(({ id }) => id === scene.chapter);
  const place = `${beside.findIndex(({ id }) => id === scene.id) + 1} of ${beside.length}`;
  const where = chapter ? `in ${chapterTitle(chapter, story)}` : "of the unplaced scenes";
  return `${place} ${where}`;
}
