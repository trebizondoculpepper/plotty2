import type { ViewProps } from "../view.ts";
import { divisionOf } from "../model/storyKind.ts";

/** For a view that doesn't follow the chapter bar. It says so while chapters are chosen. */
export function WholeStory({ story, chosenChapters }: Pick<ViewProps, "story" | "chosenChapters">) {
  if (chosenChapters.length === 0) return null;
  return <p>This view shows the whole story, not only the chosen {divisionOf(story).many}.</p>;
}
