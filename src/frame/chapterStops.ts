import type { Story } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";

/** The checkbox for all chapters. The others have the id of their chapter. */
export const ALL = "all";

/** The titles of the chosen chapters, in the order of the story. */
export function chosenTitles(story: Story, chosen: readonly string[]): readonly string[] {
  return story.chapters
    .filter(({ id }) => chosen.includes(id))
    .map((chapter) => chapterTitle(chapter, story));
}
