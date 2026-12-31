import { countWords } from "./richText.ts";
import { allChapters, partOf, placedIn } from "./placement.ts";
import {
  picturesWithout,
  deleteScenes,
  withoutBelonging,
  freshId,
  type Chapter,
  type Scene,
  type Story,
  type StoryEdit,
} from "./story.ts";
import { unplacedMiddles, withAngles } from "./sceneOrder.ts";
import { divisionOf, firstTitle } from "./storyKind.ts";
import { putAt } from "./track.ts";

/** Where a chapter lands among the others. */
export type ChapterSpot = { readonly before: string } | { readonly after: string };

/** The end of the book, or of the chapters outside it. */
export interface ChapterEnd {
  readonly endOf: "chapters" | "unplacedChapters";
}

/**
 * A place on the outer track of the wheel. The scenes stand there one after the other, from an angle
 * on. In the lists the chapter goes beside another one, or stays where it is outside the book, or
 * comes last.
 */
export interface ChapterOnTrack {
  readonly at: number;
  readonly beside: ChapterSpot | null;
}

/** Any place that a chapter can be moved to. */
export type ChapterPlace = ChapterSpot | ChapterEnd | ChapterOnTrack;

/** What goes when a chapter is deleted. */
export interface ChapterContents {
  readonly scenes: number;
  /** In the précis and the main texts. */
  readonly words: number;
  /** The scenes with something in their Jotter, and the chapter itself if it has notes. */
  readonly notes: number;
  /** The notes on passages of its scenes. They are ideas, and stay. */
  readonly passageNotes: number;
  /** The names of tags that other chapters have too. */
  readonly sharedTags: readonly string[];
}

/**
 * Moves a chapter with all its scenes, within the book, outside it, or from one to the other.
 * Nothing in them changes. When the last chapter leaves the book, an empty one takes its place.
 */
export function moveChapter(story: Story, id: string, spot: ChapterPlace): StoryEdit<Chapter> {
  if ("at" in spot) return moveOnTrack(story, id, spot);
  const besideId = "endOf" in spot ? null : "before" in spot ? spot.before : spot.after;
  const from = partOf(story, id);
  const to = "endOf" in spot ? spot.endOf : partOf(story, besideId ?? "");
  const thing = allChapters(story).find((chapter) => chapter.id === id);
  if (!thing || !from || !to) return { ok: false, problem: "missing" };
  if (besideId === id) return { ok: true, story, thing };
  const rest = { ...story, [from]: story[from].filter((chapter) => chapter !== thing) };
  const beside = rest[to].findIndex((chapter) => chapter.id === besideId);
  const at = beside < 0 ? rest[to].length : beside + ("before" in spot ? 0 : 1);
  // Only scenes outside the book have a place of their own on the outer track.
  const scenes = story.scenes.map((scene) =>
    to === "chapters" && scene.chapter === id && scene.angle !== null
      ? { ...scene, angle: null }
      : scene,
  );
  const isPlacing = scenes.some((scene, i) => scene !== story.scenes[i]);
  const moved = {
    ...rest,
    [to]: rest[to].toSpliced(at, 0, thing),
    ...(isPlacing && { scenes }),
  };
  if (from === to && moved[to].every((chapter, i) => chapter === story[to][i])) {
    return { ok: true, story, thing };
  }
  if (moved.chapters.length > 0) return { ok: true, story: moved, thing };
  const chapters = [{ id: freshId(story), title: firstTitle(story.kind), color: null, notes: "" }];
  return { ok: true, story: { ...moved, chapters }, thing };
}

function moveOnTrack(story: Story, id: string, { at, beside }: ChapterOnTrack): StoryEdit<Chapter> {
  const part = "unplacedChapters";
  const thing = story[part].find((chapter) => chapter.id === id);
  const listed: StoryEdit<Chapter> =
    thing && !beside
      ? { ok: true, story, thing }
      : moveChapter(story, id, beside ?? { endOf: part });
  if (!listed.ok) return listed;
  const own = scenesOf(story, id).map((scene) => scene.id);
  const others = new Map([...unplacedMiddles(story)].filter(([scene]) => !own.includes(scene)));
  return { ...listed, story: withAngles(listed.story, putAt(others, own, at)) };
}

/**
 * Makes a new chapter, right after that of a scene, of this scene and those that follow it there.
 * Every scene keeps its place in the story. Before a first scene there is nothing to split off,
 * and the shared unplaced chapter can't be split.
 */
export function splitChapterAt(
  story: Story,
  sceneId: string,
): StoryEdit<Chapter, "missing" | "unplaced" | "first"> {
  const scene = story.scenes.find(({ id }) => id === sceneId);
  if (!scene) return { ok: false, problem: "missing" };
  const part = scene.chapter === null ? null : partOf(story, scene.chapter);
  if (scene.chapter === null || !part) return { ok: false, problem: "unplaced" };
  const own = scenesOf(story, scene.chapter);
  const at = own.indexOf(scene);
  if (at === 0) return { ok: false, problem: "first" };
  const thing: Chapter = {
    id: freshId(story),
    title: `New ${divisionOf(story).one}`,
    color: null,
    notes: "",
  };
  const moved = new Set(own.slice(at));
  const after = story[part].findIndex(({ id }) => id === scene.chapter) + 1;
  return {
    ok: true,
    story: {
      ...story,
      [part]: story[part].toSpliced(after, 0, thing),
      scenes: story.scenes.map((each) => (moved.has(each) ? { ...each, chapter: thing.id } : each)),
    },
    thing,
  };
}

/** Deletes a chapter with its scenes. The book keeps its last one. */
export function deleteChapter(story: Story, id: string): StoryEdit<Chapter, "missing" | "last"> {
  const part = partOf(story, id);
  const thing = part && story[part].find((chapter) => chapter.id === id);
  if (!part || !thing) return { ok: false, problem: "missing" };
  if (part === "chapters" && story.chapters.length === 1) return { ok: false, problem: "last" };
  const emptied = deleteScenes(
    story,
    scenesOf(story, id).map((scene) => scene.id),
  );
  if (!emptied.ok) return emptied;
  const left = story[part].filter((chapter) => chapter !== thing);
  const pictures = picturesWithout(emptied.story, [id]);
  const ideas = withoutBelonging(emptied.story.ideas, [id]);
  return { ok: true, story: { ...emptied.story, [part]: left, ideas, pictures }, thing };
}

export function chapterContents(story: Story, chapter: Chapter): ChapterContents {
  const scenes = scenesOf(story, chapter.id);
  const others = story.scenes.filter((scene) => scene.chapter !== null && !scenes.includes(scene));
  const has = (group: readonly Scene[], tag: string) =>
    group.some(({ tags }) => tags.some((link) => link.tag === tag));
  return {
    scenes: scenes.length,
    words: scenes.reduce((sum, { precis, text }) => sum + countWords(precis) + countWords(text), 0),
    notes: [chapter, ...scenes].filter(({ notes }) => countWords(notes) > 0).length,
    passageNotes: story.ideas.filter(({ about }) => scenes.some(({ id }) => id === about?.scene))
      .length,
    sharedTags: story.tags
      .filter(({ id }) => has(scenes, id) && has(others, id))
      .map(({ name }) => name),
  };
}

/** Whether a view shows a chapter of the book. Without a choice it shows all. */
export function isChapterShown(chosen: readonly string[], chapter: string): boolean {
  return chosen.length === 0 || chosen.includes(chapter);
}

/** The same for scenes. The unplaced ones always show. */
export function shownScenes(
  story: Pick<Story, "chapters">,
  chosen: readonly string[],
): (scene: Pick<Scene, "chapter">) => boolean {
  const isPlaced = placedIn(story);
  return (scene) => {
    return scene.chapter === null || !isPlaced(scene) || isChapterShown(chosen, scene.chapter);
  };
}

function scenesOf({ scenes }: Story, id: string): readonly Scene[] {
  return scenes.filter(({ chapter }) => chapter === id);
}

/**
 * Which chapter it is, and its title where that says more, such as "Chapter 3 — The storm" or
 * "Unplaced chapter 1 — The storm".
 */
export function chapterHeading(story: Story, { id, title }: Chapter): string {
  const where = chapterWhere(story, id);
  return title.trim() === "" || title.trim() === where ? where : `${where} — ${title.trim()}`;
}

/** Which chapter it is, without its title. */
export function chapterWhere(story: Story, id: string): string {
  const part = partOf(story, id) ?? "chapters";
  const { one, One } = divisionOf(story);
  const number = story[part].findIndex((chapter) => chapter.id === id) + 1;
  return part === "chapters" ? `${One} ${number}` : `Unplaced ${one} ${number}`;
}
