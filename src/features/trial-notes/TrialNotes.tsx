import type { ViewProps } from "../../view.ts";

/** Shows what other parts of the page changed. */
export function TrialNotes({ story }: ViewProps) {
  return (
    <p>
      “{story.title}” has {story.scenes.length} scenes.
    </p>
  );
}
