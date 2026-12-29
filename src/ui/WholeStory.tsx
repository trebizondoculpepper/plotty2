import type { ViewProps } from "../view.ts";

/** For a view that doesn't follow the chapter bar. It says so while chapters are chosen. */
export function WholeStory({ chosenChapters }: Pick<ViewProps, "chosenChapters">) {
  if (chosenChapters.length === 0) return null;
  return <p>This view shows the whole story, not only the chosen chapters.</p>;
}
