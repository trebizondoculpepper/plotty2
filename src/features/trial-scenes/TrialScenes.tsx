import { addScene } from "../../model/story.ts";
import type { ViewProps } from "../../view.ts";

/** Changes the story from inside a view. */
export function TrialScenes({ story, change }: ViewProps) {
  const add = () =>
    change((now) => {
      const edit = addScene(now, null);
      return edit.ok ? edit.story : now;
    });
  return (
    <>
      <p>Scenes: {story.scenes.length}</p>
      <button type="button" onClick={add}>
        Add a scene
      </button>
    </>
  );
}
