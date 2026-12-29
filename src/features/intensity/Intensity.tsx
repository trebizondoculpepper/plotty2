import { useMemo, useState } from "react";
import { intensityGraph } from "../../model/intensityGraph.ts";
import { chooseTags, inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { editTagLink } from "../../model/tagLinks.ts";
import { threads } from "../../model/threads.ts";
import { TagChoiceList } from "../../ui/TagChoiceList.tsx";
import { Tip } from "../../ui/Tip.tsx";
import type { ViewProps } from "../../view.ts";
import { Graph, type Pull } from "./Graph.tsx";
import styles from "./Intensity.module.css";

/** How much the tags of one type matter, scene by scene. */
export function Intensity(props: ViewProps) {
  const { story, change, chosenChapters, current, onCurrent, onOpen } = props;
  const { tagChoice, onTagChoice, filter, pickedTags, onPickTags, onOpenTag } = props;
  // A tag that already stands out must be in sight.
  const [typeId, setTypeId] = useState(
    () => story.tags.find(({ id }) => pickedTags.includes(id))?.type ?? null,
  );
  const [hasOverall, setHasOverall] = useState(false);
  const [pull, setPull] = useState<Pull | null>(null);
  // While a point is dragged the graph follows, and the story changes only at the end.
  const pulled = pull && editTagLink(story, pull.scene, pull.tag, pull);
  const seen = pulled?.ok ? pulled.story : story;
  const { order } = tagChoice;
  const linked = useMemo(
    () => inThreadOrder(threads(seen), order).filter(({ scenes }) => scenes.length > 0),
    [seen, order],
  );
  const types = story.tagTypes
    .map((type) => ({ ...type, count: linked.filter(({ tag }) => tag.type === type.id).length }))
    .filter(({ count }) => count > 0);
  const type = types.find(({ id }) => id === typeId) ?? types.at(0);
  const own = linked.filter(({ tag }) => tag.type === type?.id);
  const shown = own.filter((thread) => isChosen(tagChoice, thread));
  const picked = shown.find(({ tag }) => pickedTags.includes(tag.id))?.tag.id ?? null;
  const graph = intensityGraph(seen, shown, chosenChapters);

  function pick(id: string) {
    onPickTags(id === picked ? [] : [id]);
    // A line that doesn't show can't stand out.
    if (id !== picked) onTagChoice((choice) => chooseTags(choice, [id], true));
  }

  return (
    <>
      <h2>Intensity</h2>
      {type === undefined ? (
        <p>No tags yet. Tag a scene to see it here.</p>
      ) : (
        <div className={styles.columns}>
          <div className={styles.side}>
            <label className={styles.show}>
              Show
              <select value={type.id} onChange={({ target }) => setTypeId(target.value)}>
                {types.map(({ id, name, count }) => (
                  <option key={id} value={id}>
                    {name} ({count})
                  </option>
                ))}
              </select>
            </label>
            <TagChoiceList
              story={story}
              change={change}
              threads={own}
              tagChoice={tagChoice}
              onTagChoice={onTagChoice}
              picked={picked}
              onPick={pick}
              onOpenTag={onOpenTag}
            />
            <label>
              <input
                type="checkbox"
                checked={hasOverall}
                onChange={() => setHasOverall(!hasOverall)}
              />{" "}
              Overall
            </label>
          </div>
          <div className={styles.main}>
            {shown.length === 0 && <p>Choose a tag to see its line.</p>}
            {shown.length > 0 && graph.lines.length === 0 && (
              <p>None of these tags is in the chosen chapters.</p>
            )}
            {graph.lines.length > 0 && (
              <Graph
                graph={graph}
                chapters={story.chapters}
                tags={story.tags}
                hasOverall={hasOverall}
                picked={picked}
                onPick={pick}
                current={current}
                faded={filter.faded}
                onCurrent={onCurrent}
                onOpen={onOpen}
                onPull={setPull}
                story={story}
                change={change}
              />
            )}
            {graph.lines.length > 0 && (
              <Tip name="points">
                Drag a point up or down to set its intensity; double-click it to open the scene.
              </Tip>
            )}
          </div>
        </div>
      )}
    </>
  );
}
