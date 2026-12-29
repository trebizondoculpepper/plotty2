import { useId, useMemo, useState } from "react";
import { chooseTags, inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { threads, type Thread, type ThreadScene } from "../../model/threads.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { textOn } from "../../theme/colors.ts";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import { TagChoiceList } from "../../ui/TagChoiceList.tsx";
import styles from "./Threads.module.css";

/** Every tag over time: where it comes in, what becomes of it, and where it is last seen. */
export function Threads({
  story,
  change,
  chosenChapters,
  current,
  onOpen,
  tagChoice,
  onTagChoice,
}: ViewProps) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const { order } = tagChoice;
  const all = useMemo(() => inThreadOrder(threads(story), order), [story, order]);
  const rows = all.filter((thread) => isChosen(tagChoice, thread));
  const picked = rows.find(({ tag }) => tag.id === pickedId)?.tag.id ?? null;
  const chapters = new Map(story.chapters.map((chapter) => [chapter.id, chapterTitle(chapter)]));

  function pick(id: string) {
    setPickedId(id === picked ? null : id);
    // A tag that doesn't show can't stand out.
    if (id !== picked) onTagChoice((choice) => chooseTags(choice, [id], true));
  }

  return (
    <>
      <h2>Threads</h2>
      <p className={styles.quiet}>Each tag through the whole story.</p>
      <WholeStory chosenChapters={chosenChapters} />
      <div className={styles.columns}>
        <TagChoiceList
          story={story}
          change={change}
          threads={all}
          tagChoice={tagChoice}
          onTagChoice={onTagChoice}
          picked={picked}
          onPick={pick}
          canAdd
        />
        <div>
          {rows.length === 0 && (
            <p>
              {all.length === 0
                ? "No tags yet. Tag a scene to follow it here."
                : "Choose a tag to see its thread."}
            </p>
          )}
          {rows.map((thread) => (
            <Lane
              key={thread.tag.id}
              thread={thread}
              isFaded={picked !== null && thread.tag.id !== picked}
              chapters={chapters}
              current={current}
              onOpen={onOpen}
            />
          ))}
        </div>
      </div>
    </>
  );
}

interface LaneProps extends Pick<ViewProps, "current" | "onOpen"> {
  readonly thread: Thread;
  /** Another tag is picked out. */
  readonly isFaded: boolean;
  readonly chapters: ReadonlyMap<string, string>;
}

function Lane({ thread: { tag, scenes, goneFor }, isFaded, chapters, current, onOpen }: LaneProps) {
  const id = useId();
  const box = ({ scene, link, name }: ThreadScene) => (
    <li key={scene.id}>
      <button
        type="button"
        aria-current={scene.id === current}
        data-unplaced={scene.chapter === null}
        title={`${chapters.get(scene.chapter ?? "") ?? "In no chapter"}, intensity ${link.intensity}`}
        style={{ background: tag.color, color: textOn(tag.color) }}
        onClick={() => onOpen(scene.id)}
      >
        <span>
          {name} — {sceneTitle(scene)}
        </span>
        {link.role !== "" && <strong>{link.role}</strong>}
      </button>
    </li>
  );
  const placed = scenes.filter(({ scene }) => scene.chapter !== null);
  return (
    <section aria-labelledby={id} className={styles.lane} data-faded={isFaded}>
      <h3 id={id}>
        {tag.icon} {tag.name}
      </h3>
      {scenes.length === 0 && <p className={styles.quiet}>No scenes yet</p>}
      <ol>
        {placed.map(box)}
        {goneFor > 0 && (
          <li className={styles.quiet}>
            not seen in the last{" "}
            {goneFor === 1 ? "scene" : `${goneFor.toLocaleString("en")} scenes`}
          </li>
        )}
        {scenes.filter(({ scene }) => scene.chapter === null).map(box)}
      </ol>
    </section>
  );
}
