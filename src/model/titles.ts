import type { Chapter, Scene } from "./story.ts";

/** The title of a scene as it shows, also when it has none. */
export function sceneTitle({ title }: Pick<Scene, "title">): string {
  return title.trim() === "" ? "Untitled" : title;
}

/** The title of a chapter as it shows, also when it has none. */
export function chapterTitle({ title }: Pick<Chapter, "title">): string {
  return title.trim() === "" ? "Untitled chapter" : title;
}
