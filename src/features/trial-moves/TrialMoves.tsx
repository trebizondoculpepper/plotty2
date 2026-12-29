/* The scenes are more than the words of an option in a form. */
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId } from "react";
import { storyOrder } from "../../model/sceneOrder.ts";
import { addChapter, addScene, type Scene } from "../../model/story.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { useDropEnd, useMovableScene } from "../../ui/useMovableScene.ts";
import { useSelection, type Selecting } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./TrialMoves.module.css";

/** Moves scenes between the lists of two chapters and the unplaced ones. */
export function TrialMoves({
  story,
  change,
  undo,
  current,
  onCurrent,
  onOpen,
  onSelected,
}: ViewProps) {
  const scenes = storyOrder(story);
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected,
  });
  const fill = () =>
    change((now) => {
      const chapter = addChapter(now);
      const [one, two] = chapter.story.chapters;
      return [one.id, one.id, one.id, two.id, two.id, null].reduce((story, chapter, i) => {
        const edit = addScene(story, chapter, { title: `Scene ${i + 1}` });
        return edit.ok ? edit.story : story;
      }, chapter.story);
    });
  const lists = [
    ...story.chapters.map(({ id }, i) => ({ id, name: `Chapter ${i + 1}` })),
    { id: null, name: "Unplaced" },
  ];
  return (
    <SceneActions story={story} change={change} undo={undo} selecting={selecting}>
      <button type="button" onClick={fill}>
        Fill the story
      </button>
      <input type="text" aria-label="Something to type" />
      <SceneMoves story={story} selected={selecting.selected}>
        <div className={styles.lists}>
          {lists.map(({ id, name }) => (
            <List
              key={id}
              chapter={id}
              name={name}
              scenes={scenes.filter(({ chapter }) => chapter === id)}
              selecting={selecting}
            />
          ))}
        </div>
      </SceneMoves>
    </SceneActions>
  );
}

interface ListProps {
  readonly chapter: string | null;
  readonly name: string;
  readonly scenes: readonly Scene[];
  readonly selecting: Selecting;
}

function List({ chapter, name, scenes, selecting }: ListProps) {
  const heading = useId();
  const { className, ...drop } = useDropEnd(chapter);
  return (
    <section {...drop} aria-labelledby={heading} className={`${styles.list} ${className}`}>
      <h2 id={heading}>{name}</h2>
      {scenes.length > 0 && (
        <div role="listbox" aria-labelledby={heading} aria-multiselectable="true">
          {scenes.map((scene) => (
            <Item key={scene.id} scene={scene} selecting={selecting} />
          ))}
        </div>
      )}
    </section>
  );
}

function Item({ scene: { id, title }, selecting }: { scene: Scene; selecting: Selecting }) {
  const { moveProps, gripRef } = useMovableScene(id);
  return (
    <div
      {...selecting.sceneProps(id)}
      {...moveProps}
      role="option"
      aria-selected={selecting.selected.includes(id)}
    >
      <SceneGrip gripRef={gripRef} />
      {title}
    </div>
  );
}
