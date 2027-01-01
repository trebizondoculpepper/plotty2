import { useState } from "react";
import { moveScenes, storyOrder } from "../../model/sceneOrder.ts";
import { addScene } from "../../model/story.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { isOfStory } from "../../model/tagTypes.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";

/** Changes the story from inside a view, and selects scenes. */
export function TrialScenes({
  story,
  change,
  undo,
  current,
  onCurrent,
  onOpen,
  onSelected,
}: ViewProps) {
  const [opened, setOpened] = useState("nothing");
  const scenes = storyOrder(story);
  const titleOf = (id: string) => scenes.find((scene) => scene.id === id)?.title ?? "";
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen(id) {
      setOpened(titleOf(id));
      onOpen(id);
    },
    onSelected,
  });
  const { selected, sceneProps } = selecting;
  const add = () =>
    change((now) => {
      const edit = addScene(now, null, { title: `Scene ${now.scenes.length + 1}` });
      return edit.ok ? edit.story : now;
    });
  const tag = () =>
    change((now) =>
      selected.reduce((story, id) => {
        const edit = linkTag(story, id, now.tags.find(({ type }) => isOfStory(type))?.id ?? "");
        return edit.ok ? edit.story : story;
      }, now),
    );
  const place = () =>
    change((now) => {
      const edit = moveScenes(now, selected, { endOf: now.chapters[0].id });
      return edit.ok ? edit.story : now;
    });
  return (
    <SceneActions story={story} change={change} undo={undo} selecting={selecting}>
      <p>Scenes: {scenes.length}</p>
      <p>Opened: {opened}</p>
      <button type="button" onClick={tag}>
        Give the first tag
      </button>
      <button type="button" onClick={place}>
        Put at the end of the chapter
      </button>
      <button type="button" onClick={add}>
        Add a scene
      </button>
      {scenes.length > 0 && (
        // A table whose rows can be selected is a grid, and has no tag of its own.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
        <table role="grid" aria-label="Scenes" aria-multiselectable="true">
          <tbody>
            {scenes.map(({ id, title }) => (
              <tr key={id} {...sceneProps(id)} aria-selected={selected.includes(id)}>
                <td>{title}</td>
                <td>
                  <input type="text" aria-label={`Note on ${title}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SceneActions>
  );
}
