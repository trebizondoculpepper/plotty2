import type { ViewProps } from "../../view.ts";

/** Shows what other parts of the page changed. */
export function TrialNotes({ story, current }: ViewProps) {
  const scene = story.scenes.find(({ id }) => id === current);
  return (
    <>
      <p>
        “{story.title}” has {story.scenes.length} scenes.
      </p>
      {scene && <p>Last clicked: {scene.title}</p>}
    </>
  );
}
