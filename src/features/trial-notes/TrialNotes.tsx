import { chooseTags, isChosen } from "../../model/tagChoice.ts";
import { threads } from "../../model/threads.ts";
import type { ViewProps } from "../../view.ts";

/** Shows what other parts of the page changed. */
export function TrialNotes({ story, current, tagChoice, onTagChoice }: ViewProps) {
  const scene = story.scenes.find(({ id }) => id === current);
  const chosen = threads(story).filter((thread) => isChosen(tagChoice, thread));
  return (
    <>
      <p>
        “{story.title}” has {story.scenes.length} scenes.
      </p>
      <p>Tags to show: {chosen.map(({ tag }) => tag.name).join(", ") || "none"}</p>
      <button
        type="button"
        onClick={() =>
          onTagChoice((choice) =>
            chooseTags(
              choice,
              chosen.map(({ tag }) => tag.id),
              false,
            ),
          )
        }
      >
        Show no tags
      </button>
      {scene && <p>Last clicked: {scene.title}</p>}
    </>
  );
}
