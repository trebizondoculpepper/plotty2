import { useId, useMemo } from "react";
import { threads, type Thread, type ThreadScene } from "../../model/threads.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { textOn } from "../../theme/colors.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Threads.module.css";

/** Every tag over time: where it comes in, what becomes of it, and where it is last seen. */
export function Threads({ story, current, onOpen }: ViewProps) {
  const rows = useMemo(() => threads(story), [story]);
  const chapters = new Map(story.chapters.map((chapter) => [chapter.id, chapterTitle(chapter)]));
  return (
    <>
      <h2>Threads</h2>
      <p className={styles.quiet}>Each tag through the whole story.</p>
      {rows.length === 0 && (
        <p>
          {story.tags.length === 0 && "No tags yet. "}
          Tag a scene to follow it here.
        </p>
      )}
      {rows.map((thread) => (
        <Lane
          key={thread.tag.id}
          thread={thread}
          chapters={chapters}
          current={current}
          onOpen={onOpen}
        />
      ))}
    </>
  );
}

interface LaneProps extends Pick<ViewProps, "current" | "onOpen"> {
  readonly thread: Thread;
  readonly chapters: ReadonlyMap<string, string>;
}

function Lane({ thread: { tag, scenes, goneFor }, chapters, current, onOpen }: LaneProps) {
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
    <section aria-labelledby={id} className={styles.lane}>
      <h3 id={id}>
        {tag.icon} {tag.name}
      </h3>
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
