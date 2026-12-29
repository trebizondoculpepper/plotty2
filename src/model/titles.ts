import type { Chapter, Idea, Scene } from "./story.ts";

/** The title of a scene as it shows, also when it has none. */
export function sceneTitle({ title }: Pick<Scene, "title">): string {
  return title.trim() === "" ? "Untitled" : title;
}

/** The title of a chapter as it shows, also when it has none. */
export function chapterTitle({ title }: Pick<Chapter, "title">): string {
  return title.trim() === "" ? "Untitled chapter" : title;
}

/** The words of an idea as they show. A note without any shows its passage. */
export function ideaWords({ text, about }: Pick<Idea, "text" | "about">): string {
  return text.trim() === "" && about ? `“${about.passage}”` : text;
}
