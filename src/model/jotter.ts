import { allChapters } from "./placement.ts";
import type { Chapter, Scene, Story } from "./story.ts";

export type JotterTab = "scene" | "chapter" | "book";

/** What the author asked for by hand. */
export interface JotterChoice {
  readonly tab: JotterTab;
  /** A chapter other than the one that the Jotter would show by itself. */
  readonly chapter?: string;
}

export interface JotterPages {
  /** null when no scene was clicked. */
  readonly scene: Scene | null;
  /** null when there is no single chapter that it could be. */
  readonly chapter: Chapter | null;
  readonly open: JotterTab;
}

/** Whose notes the Jotter can show, and whose it does. */
export function jotterPages(
  story: Pick<Story, "scenes" | "chapters" | "unplacedChapters">,
  clicked: string | null,
  chosenChapters: readonly string[],
  choice: JotterChoice | null,
): JotterPages {
  const scene = story.scenes.find(({ id }) => id === clicked) ?? null;
  const find = (wanted: string | null | undefined) =>
    allChapters(story).find(({ id }) => id === wanted);
  const single = chosenChapters.length === 1 ? chosenChapters[0] : null;
  const chapter = find(choice?.chapter) ?? find(scene?.chapter) ?? find(single) ?? null;

  const pages = { scene, chapter };
  const has = { scene: scene !== null, chapter: chapter !== null, book: true };
  if (choice && has[choice.tab]) return { ...pages, open: choice.tab };
  if (scene) return { ...pages, open: "scene" };
  return { ...pages, open: chapter ? "chapter" : "book" };
}
