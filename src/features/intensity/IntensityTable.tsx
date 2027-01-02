import { tagColor } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import { overall, type IntensityGraph } from "../../model/intensityGraph.ts";
import type { Scene, Tag } from "../../model/story.ts";
import { editTagLink, linkTag, unlinkTag } from "../../model/tagLinks.ts";
import type { Thread } from "../../model/threads.ts";
import { chapterPlace, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { DraftField } from "../../ui/DraftField.tsx";
import { useSceneActions } from "../../ui/SceneActions.tsx";
import { Said } from "../../ui/Said.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import { INTENSITY_HINT, typedIntensity } from "../../ui/typedIntensity.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./IntensityTable.module.css";
import { useSaid } from "../../ui/useSaid.ts";
import { Tip } from "../../ui/Tip.tsx";
import { TouchWord } from "../../ui/TouchWord.tsx";

interface IntensityTableProps extends Pick<ViewProps, "story" | "change" | "current" | "onOpen"> {
  readonly graph: IntensityGraph;
  /** The tags that show, each a column. */
  readonly threads: readonly Thread[];
  readonly hasOverall: boolean;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
}

/** The graph in numbers, which can be read and changed without a pointer. */
export function IntensityTable(props: IntensityTableProps) {
  const { story, change, current, onOpen, graph, threads, hasOverall, faded } = props;
  const { openMenu } = useSceneActions();
  const [said, setSaid] = useSaid();
  const { columns, unplaced, lines } = graph;
  const sums = overall(lines, columns.length);
  const rows = [
    ...columns.map(({ scene, number }, i) => ({ scene, number, sum: sums[i] })),
    ...unplaced.map((scene) => ({ scene, number: null, sum: null })),
  ];
  const names = distinctTitles(
    rows.map(({ scene }) => scene),
    scenePlaces(story),
  );

  function set(scene: Scene, tag: Tag, text: string): string | null {
    const intensity = typedIntensity(text);
    // Emptying a field could happen by accident, so that it doesn't take the tag off.
    if (intensity === null) return INTENSITY_HINT;
    const name = names.get(scene.id) ?? "";
    const isLinked = scene.tags.some((link) => link.tag === tag.id);
    const edit = attempt(story, change, (now) =>
      isLinked
        ? editTagLink(now, scene.id, tag.id, { intensity })
        : linkTag(now, scene.id, tag.id, { intensity }),
    );
    if (!edit.ok) return INTENSITY_HINT;
    const is = edit.thing.intensity;
    setSaid(
      isLinked
        ? `${tag.name} in ${name}: intensity ${is}.`
        : `${name} now has ${tag.name}, at intensity ${is}.`,
    );
    return null;
  }

  return (
    <div className={styles.scroller}>
      <table aria-label="Intensity by scene" className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Scene</th>
            {threads.map(({ tag }) => (
              <th key={tag.id} scope="col">
                <span
                  className={styles.swatch}
                  aria-hidden="true"
                  style={{ background: tagColor(tag) }}
                />
                <TagName tag={tag} />
              </th>
            ))}
            {hasOverall && <th scope="col">Overall</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ scene, number, sum }) => {
            const name = names.get(scene.id) ?? "";
            return (
              <tr key={scene.id} data-row-of={scene.id}>
                <th scope="row">
                  <div className={styles.scene}>
                    <button
                      type="button"
                      data-scene={scene.id}
                      aria-current={scene.id === current}
                      onClick={() => onOpen(scene.id)}
                    >
                      {number !== null && `${number}. `}
                      {sceneTitle(scene)}
                    </button>
                    <Tip>
                      <button
                        type="button"
                        aria-haspopup="menu"
                        aria-label={`Scene actions for ${name}`}
                        onClick={({ currentTarget }) => openMenu(scene.id, currentTarget)}
                      >
                        ⋮<TouchWord>Actions</TouchWord>
                      </button>
                    </Tip>
                  </div>
                  <small>
                    {chapterPlace(story, scene.chapter)}
                    {faded.has(scene.id) && ". Left out by the filter"}
                  </small>
                </th>
                {threads.map(({ tag }) => {
                  const link = scene.tags.find((one) => one.tag === tag.id);
                  return (
                    <td key={tag.id}>
                      <div className={styles.cell}>
                        <DraftField
                          label={tag.name}
                          where={name}
                          hideLabel
                          inputMode="decimal"
                          placeholder="not tagged"
                          value={link ? String(link.intensity) : ""}
                          onSave={(text) => set(scene, tag, text)}
                        />
                        {link && (
                          <Tip>
                            <button
                              type="button"
                              aria-label={`Untag ${name}, ${tag.name}`}
                              onClick={({ currentTarget }) => {
                                currentTarget.closest("td")?.querySelector("input")?.focus();
                                attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id));
                                setSaid(`${tag.name} taken off ${name}.`);
                              }}
                            >
                              ×<TouchWord>Untag</TouchWord>
                            </button>
                          </Tip>
                        )}
                      </div>
                      {link && link.role !== "" && <small>{link.role}</small>}
                    </td>
                  );
                })}
                {hasOverall && <td>{sum}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      <Said>{said}</Said>
    </div>
  );
}
