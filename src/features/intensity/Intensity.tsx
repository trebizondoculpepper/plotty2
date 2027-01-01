import { isOfStory, TAG_TYPES } from "../../model/tagTypes.ts";
import { useContext, useMemo, useState } from "react";
import { intensityGraph } from "../../model/intensityGraph.ts";
import { chooseTags, inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { editTagLink } from "../../model/tagLinks.ts";
import { threads } from "../../model/threads.ts";
import { BarContext, ChaptersContext } from "../../ui/barContext.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { TagChoiceList } from "../../ui/TagChoiceList.tsx";
import { NOTHING } from "../../state/selection.ts";
import type { ViewProps } from "../../view.ts";
import { Graph, type Pull } from "./Graph.tsx";
import { IntensityTable } from "./IntensityTable.tsx";
import styles from "./Intensity.module.css";
import { divisionOf } from "../../model/storyKind.ts";

/** How much the tags of one type matter, scene by scene. */
export function Intensity(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, onSceneJotter } = props;
  const { tagChoice, onTagChoice, filter, pickedTags, onPickTags, onOpenTag } = props;
  // A tag that already stands out must be in sight, unless it isn't about the story.
  const [typeId, setTypeId] = useState(
    () =>
      story.tags.find(({ id, type }) => pickedTags.includes(id) && isOfStory(type))?.type ?? null,
  );
  const [isTable, setIsTable] = useState(false);
  const [hasOverall, setHasOverall] = useState(false);
  const chapters = useContext(ChaptersContext);
  /** Where "Scene actions" stands. */
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [selection, setSelection] = useState(NOTHING);
  const [pull, setPull] = useState<Pull | null>(null);
  // While a point is dragged the graph follows, and the story changes only at the end.
  const pulled = pull && editTagLink(story, pull.scene, pull.tag, pull);
  const seen = pulled?.ok ? pulled.story : story;
  const { order } = tagChoice;
  const linked = useMemo(
    () => inThreadOrder(threads(seen), order).filter(({ scenes }) => scenes.length > 0),
    [seen, order],
  );
  const types = TAG_TYPES.map((type) => ({
    ...type,
    count: linked.filter(({ tag }) => tag.type === type.id).length,
  })).filter(({ count }) => count > 0);
  const type = types.find(({ id }) => id === typeId) ?? types.find(({ id }) => isOfStory(id));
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
      {/* In the table each scene has a button of its own. All of it stays when the last scene with a
 tag is deleted, to say so. */}
      <BarContext value={isTable ? null : bar}>
        <SceneActions
          story={story}
          change={change}
          undo={undo}
          // The points have a menu and keys of their own.
          hasMenu={isTable}
          selecting={{
            selected: NOTHING.chosen,
            select: onCurrent,
            open: onOpen,
            areaProps: {},
          }}
          onJotter={onSceneJotter}
        >
          {types.length === 0 ? (
            <>
              <div className={styles.row}>{chapters}</div>
              <p>No tags yet. Tag a scene to see it here.</p>
            </>
          ) : (
            <div className={styles.columns}>
              <div className={styles.side}>
                <label className={styles.show}>
                  Show
                  <select
                    value={type?.id ?? ""}
                    onChange={({ target }) =>
                      setTypeId(types.find(({ id }) => id === target.value)?.id ?? null)
                    }
                  >
                    {type === undefined && (
                      <option value="" disabled>
                        Choose a type
                      </option>
                    )}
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
                <div className={styles.row}>
                  <fieldset aria-label="Layout" className={styles.layout}>
                    <button type="button" aria-pressed={!isTable} onClick={() => setIsTable(false)}>
                      Graph
                    </button>
                    <button type="button" aria-pressed={isTable} onClick={() => setIsTable(true)}>
                      Table
                    </button>
                  </fieldset>
                  {chapters}
                  <span ref={setBar} className={styles.bar} />
                </div>
                {shown.length === 0 && (
                  <p>
                    {type === undefined
                      ? "All tags here are of the type Utility. Choose it in “Show” to see them."
                      : "Choose a tag to see its line."}
                  </p>
                )}
                {isTable && shown.length > 0 && (
                  <IntensityTable
                    story={story}
                    change={change}
                    graph={graph}
                    threads={shown}
                    hasOverall={hasOverall}
                    current={current}
                    faded={filter.faded}
                    onOpen={onOpen}
                  />
                )}
                {!isTable && shown.length > 0 && graph.lines.length === 0 && (
                  <p>None of these tags is in the chosen {divisionOf(story).many}.</p>
                )}
                {!isTable && graph.lines.length > 0 && (
                  <Graph
                    graph={graph}
                    hasOverall={hasOverall}
                    picked={picked}
                    onPick={pick}
                    current={current}
                    faded={filter.faded}
                    onCurrent={onCurrent}
                    onOpen={onOpen}
                    onPull={setPull}
                    selection={selection}
                    onSelection={setSelection}
                    story={story}
                    change={change}
                  />
                )}
              </div>
            </div>
          )}
        </SceneActions>
      </BarContext>
    </>
  );
}
