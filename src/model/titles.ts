import { allChapters } from "./placement.ts";
import type { Chapter, Idea, Scene, Story } from "./story.ts";
import { divisionOf } from "./storyKind.ts";

/** The title of a scene as it shows, also when it has none. */
export function sceneTitle({ title }: Pick<Scene, "title">): string {
  return title.trim() === "" ? "Untitled" : title;
}

/** The title of a chapter as it shows, also when it has none. */
export function chapterTitle(
  { title }: Pick<Chapter, "title">,
  story: Pick<Story, "kind">,
): string {
  return title.trim() === "" ? `Untitled ${divisionOf(story).one}` : title;
}

/**
 * What to call where a scene is: the title of a chapter of the book, "Unplaced: " and the title of
 * one outside it, or "Unplaced" without any.
 */
export function chapterPlace(story: Story, id: string | null): string {
  const chapter = allChapters(story).find((each) => each.id === id);
  if (!chapter) return "Unplaced";
  const title = chapterTitle(chapter, story);
  return story.chapters.includes(chapter) ? title : `Unplaced: ${title}`;
}

/** The words of an idea as they show. A note without any shows its passage. */
export function ideaWords({ text, about }: Pick<Idea, "text" | "about">): string {
  return text.trim() === "" && about ? `“${about.passage}”` : text;
}

/** What a story is called where it has no title yet. */
export function storyTitle({ title }: Pick<Story, "title">): string {
  return title.trim() === "" ? "Untitled plot" : title;
}

/** What kind of story it is, and its title, such as "Novel — Cinderella". */
export function storyHeading(story: Pick<Story, "title" | "kind">): string {
  return `${story.kind === "play" ? "Play" : "Novel"} — ${storyTitle(story).trim()}`;
}
