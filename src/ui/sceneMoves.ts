import { allChapters, partOf } from "../model/placement.ts";
import type { ChapterEnd, ChapterSpot } from "../model/chapters.ts";
import type { SceneSpot } from "../model/sceneOrder.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import type { Chapter, Scene, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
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

/**
 * Where a chapter lands that is dropped at a point. On the left half of another it comes before it.
 * On the scenes without a chapter it leaves the book, as the last one there.
 */
export function chapterSpotUnder(x: number, y: number): ChapterSpot | ChapterEnd | null {
  const place = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-chapter]");
  const id = place?.dataset.dropChapter;
  if (!place || id === undefined) return null;
  if (id === "") return { endOf: "unplacedChapters" };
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

/** The same after moving a chapter. */
export function chapterMoveWords(after: Story, moved: Chapter): string {
  return `${chapterTitle(moved, after)} moved: ${chapterPlaceWords(after, moved)}.`;
}

/** The same after adding one. */
export function chapterAddWords(after: Story, added: Chapter): string {
  return `${chapterTitle(added, after)} added: ${chapterPlaceWords(after, added)}.`;
}

/** The same after splitting one. */
export function chapterSplitWords(after: Story, made: Chapter): string {
  return `${chapterTitle(made, after)} made: ${chapterPlaceWords(after, made)}.`;
}

/** "chapter 2 of 5" or "unplaced chapter 1 of 1". */
function chapterPlaceWords(story: Story, chapter: Chapter): string {
  const part = partOf(story, chapter.id) ?? "chapters";
  const place = story[part].findIndex(({ id }) => id === chapter.id) + 1;
  const one = `${part === "chapters" ? "" : "unplaced "}${divisionOf(story).one}`;
  return `${one} ${place} of ${story[part].length}`;
}

/** What a screen reader says after adding a scene. */
export function addWords(story: Story, scene: Scene): string {
  return `${sceneTitle(scene)} added: ${placeWords(story, scene)}.`;
}

/** "2 of 3 in Arrival. Between Ash and Snow". */
function placeWords(story: Story, { id, chapter }: Scene): string {
  const beside = storyOrder(story).filter((scene) => scene.chapter === chapter);
  const at = beside.findIndex((scene) => scene.id === id);
  const [before, after] = [beside.at(at - 1), beside.at(at + 1)].map(
    (scene) => scene && sceneTitle(scene),
  );
  const place = scenePlaces(story).get(id) ?? "";
  if (beside.length === 1) return place;
  if (at === 0) return `${place}. Before ${after}`;
  if (at === beside.length - 1) return `${place}. After ${before}`;
  return `${place}. Between ${before} and ${after}`;
}

/** The element with the words for where a scene is. See `ScenePlaces`. */
export const placeId = (scene: string) => `place-${scene}`;

/**
 * Where each scene is: "2 of 3 in Arrival". It tells scenes of the same title apart, and also
 * chapters: "1 of 3 in The Ball, chapter 2" and "1 of 3 in the unplaced The Ball".
 */
export function scenePlaces(
  story: Pick<Story, "kind" | "chapters" | "unplacedChapters" | "scenes">,
): ReadonlyMap<string, string> {
  const order = storyOrder(story);
  const places = new Map<string, string>();
  const nameOf = (chapter: Chapter) => {
    const part = story.chapters.includes(chapter) ? "chapters" : "unplacedChapters";
    const title = chapterTitle(chapter, story);
    const name = part === "chapters" ? title : `the unplaced ${title}`;
    if (story[part].filter((each) => chapterTitle(each, story) === title).length === 1) return name;
    return `${name}, ${divisionOf(story).one} ${story[part].indexOf(chapter) + 1}`;
  };
  for (const chapter of [...allChapters(story), null]) {
    const own = order.filter((scene) => scene.chapter === (chapter?.id ?? null));
    const where = chapter ? `in ${nameOf(chapter)}` : "of the unplaced scenes";
    own.forEach(({ id }, i) => places.set(id, `${i + 1} of ${own.length} ${where}`));
  }
  return places;
}

/**
 * What to call each of these scenes in the names of buttons and fields: its title, and also its
 * place where another of them has the same title.
 */
export function distinctTitles(
  scenes: readonly Scene[],
  places: ReadonlyMap<string, string>,
): ReadonlyMap<string, string> {
  const titles = scenes.map(sceneTitle);
  return new Map(
    scenes.map(({ id }, i) => {
      const isRepeated = titles.filter((title) => title === titles[i]).length > 1;
      return [id, isRepeated ? `${titles[i]}, ${places.get(id)}` : titles[i]];
    }),
  );
}
