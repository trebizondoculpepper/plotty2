import { countWords } from "./richText.ts";
import {
  deleteScenes,
  freshId,
  type Chapter,
  type Scene,
  type Story,
  type StoryEdit,
} from "./story.ts";
import { divisionOf } from "./storyKind.ts";

/** Where a chapter lands among the others. */
export type ChapterSpot = { readonly before: string } | { readonly after: string };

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

/** Moves a chapter with all its scenes. */
export function moveChapter(story: Story, id: string, spot: ChapterSpot): StoryEdit<Chapter> {
  const { chapters } = story;
  const thing = chapters.find((chapter) => chapter.id === id);
  const besideId = "before" in spot ? spot.before : spot.after;
  if (!thing || !chapters.some((chapter) => chapter.id === besideId)) {
    return { ok: false, problem: "missing" };
  }
  if (besideId === id) return { ok: true, story, thing };
  const rest = chapters.filter((chapter) => chapter !== thing);
  const at = rest.findIndex((chapter) => chapter.id === besideId) + ("before" in spot ? 0 : 1);
  const moved = rest.toSpliced(at, 0, thing);
  if (moved.every((chapter, i) => chapter === chapters[i])) return { ok: true, story, thing };
  return { ok: true, story: { ...story, chapters: moved }, thing };
}

/**
 * Makes a new chapter, right after that of a scene, of this scene and those that follow it there.
 * Every scene keeps its place in the story. Before a first scene there is nothing to split off.
 */
export function splitChapterAt(
  story: Story,
  sceneId: string,
): StoryEdit<Chapter, "missing" | "unplaced" | "first"> {
  const scene = story.scenes.find(({ id }) => id === sceneId);
  if (!scene) return { ok: false, problem: "missing" };
  if (scene.chapter === null) return { ok: false, problem: "unplaced" };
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
  const after = story.chapters.findIndex(({ id }) => id === scene.chapter) + 1;
  return {
    ok: true,
    story: {
      ...story,
      chapters: story.chapters.toSpliced(after, 0, thing),
      scenes: story.scenes.map((each) => (moved.has(each) ? { ...each, chapter: thing.id } : each)),
    },
    thing,
  };
}

/** Deletes a chapter with its scenes. Unplaced scenes are in no chapter, and stay. */
export function deleteChapter(story: Story, id: string): StoryEdit<Chapter, "missing" | "last"> {
  const thing = story.chapters.find((chapter) => chapter.id === id);
  if (!thing) return { ok: false, problem: "missing" };
  if (story.chapters.length === 1) return { ok: false, problem: "last" };
  const emptied = deleteScenes(
    story,
    scenesOf(story, id).map((scene) => scene.id),
  );
  if (!emptied.ok) return emptied;
  const chapters = story.chapters.filter((chapter) => chapter !== thing);
  return { ok: true, story: { ...emptied.story, chapters }, thing };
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

/** Whether a view shows a chapter. Without a choice it shows all, and it always shows the unplaced scenes. */
export function isChapterShown(chosen: readonly string[], chapter: string | null): boolean {
  return chosen.length === 0 || chapter === null || chosen.includes(chapter);
}

function scenesOf({ scenes }: Story, id: string): readonly Scene[] {
  return scenes.filter(({ chapter }) => chapter === id);
}

/** Which chapter it is, and its title where that says more, such as "Chapter 3 — The storm". */
export function chapterHeading(story: Story, { id, title }: Chapter): string {
  const number = story.chapters.findIndex((chapter) => chapter.id === id) + 1;
  const where = `${divisionOf(story).One} ${number}`;
  return title.trim() === "" || title.trim() === where ? where : `${where} — ${title.trim()}`;
}
