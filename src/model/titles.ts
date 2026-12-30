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
