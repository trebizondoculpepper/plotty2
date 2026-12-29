// A card has fields and buttons, so a column is a grid of rows, which can be selected.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, type KeyboardEvent, type ReactNode } from "react";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { editScene, type Chapter, type Scene } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { useDropEnd, useMovableChapter, useMovableScene } from "../../ui/useMovableScene.ts";
import type { Selecting } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Overview.module.css";

interface CardsProps extends Pick<ViewProps, "story" | "change" | "current"> {
  readonly selecting: Selecting;
  /** The colour that each placed scene has by its place. */
  readonly colors: ReadonlyMap<string, number>;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
  readonly onAdd: (spot: SceneSpot) => void;
}

interface ColumnProps extends CardsProps {
  readonly scenes: readonly Scene[];
  readonly isFolded: boolean;
}

interface ChapterColumnProps extends ColumnProps {
  readonly chapter: Chapter;
  /** Null for a chapter that is alone, which can't be folded. */
  readonly onFold: (() => void) | null;
  readonly onStep: (by: 1 | -1) => void;
}

/** A chapter with its placed scenes, which can be moved as a whole. */
export function ChapterColumn({ chapter, onFold, onStep, ...rest }: ChapterColumnProps) {
  const { moveProps, side, gripRef } = useMovableChapter(chapter.id);
  const title = chapterTitle(chapter);
  const name = `${title} (${rest.scenes.length})`;

  function onKeyDown(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if ((by !== 1 && by !== -1) || !(event.metaKey || event.ctrlKey)) return;
    if (event.altKey || event.shiftKey) return;
    event.preventDefault();
    onStep(by);
  }

  return (
    <div {...moveProps} data-side={side} data-column={chapter.id} className={styles.place}>
      <Column
        {...rest}
        spotAtEnd={{ endOf: chapter.id }}
        heading={
          <>
            {onFold && <SceneGrip gripRef={gripRef} />}
            <h2>
              {onFold ? (
                <button
                  type="button"
                  aria-expanded={!rest.isFolded}
                  aria-keyshortcuts="Meta+ArrowLeft Meta+ArrowRight"
                  title={title}
                  onClick={onFold}
                  onKeyDown={onKeyDown}
                >
                  {name}
                </button>
              ) : (
                name
              )}
            </h2>
          </>
        }
      />
    </div>
  );
}

/** The scenes that are in no chapter. */
export function UnplacedColumn({ onFold, ...rest }: ColumnProps & { readonly onFold: () => void }) {
  return (
    <div className={`${styles.place} ${styles.unplaced}`}>
      <Column
        {...rest}
        spotAtEnd={{ endOf: null }}
        heading={
          <h2>
            <button type="button" aria-expanded={!rest.isFolded} onClick={onFold}>
              Unplaced ({rest.scenes.length})
            </button>
          </h2>
        }
      />
    </div>
  );
}

interface AnyColumnProps extends ColumnProps {
  readonly heading: ReactNode;
  readonly spotAtEnd: { readonly endOf: string | null };
}

function Column({ scenes, isFolded, heading, spotAtEnd, ...cards }: AnyColumnProps) {
  const id = useId();
  const { className, ...drop } = useDropEnd(spotAtEnd.endOf);
  return (
    <section
      {...drop}
      aria-labelledby={id}
      data-folded={isFolded}
      className={`${styles.column} ${className}`}
    >
      <header id={id} className={styles.heading}>
        {heading}
      </header>
      {!isFolded && (
        <div className={styles.cards}>
          {scenes.length === 0 ? (
            <p>No cards</p>
          ) : (
            <div role="grid" aria-labelledby={id} aria-multiselectable="true">
              {scenes.map((scene) => (
                <Card key={scene.id} {...cards} scene={scene} />
              ))}
            </div>
          )}
          <AddHere name="Add a scene at the end" onAdd={() => cards.onAdd(spotAtEnd)} />
        </div>
      )}
    </section>
  );
}

function Card({
  scene,
  story,
  change,
  current,
  selecting,
  colors,
  faded,
  onAdd,
}: CardsProps & { readonly scene: Scene }) {
  const { id, title } = scene;
  const { moveProps, gripRef } = useMovableScene(id);
  const { className, ...move } = moveProps;
  return (
    <div
      {...selecting.sceneProps(id)}
      {...move}
      role="row"
      aria-label={sceneTitle(scene)}
      aria-selected={selecting.selected.includes(id)}
      aria-current={id === current}
      data-quarter={colors.get(id)}
      data-dimmed={faded.has(id)}
      className={`${styles.card} ${className}`}
    >
      <div role="gridcell" className={styles.gap}>
        <AddHere
          name={`Add a scene before ${sceneTitle(scene)}`}
          onAdd={() => onAdd({ before: id })}
        />
      </div>
      <div role="gridcell" className={styles.title}>
        <SceneGrip gripRef={gripRef} />
        <textarea
          rows={1}
          aria-label={`Title of ${sceneTitle(scene)}`}
          placeholder="Untitled"
          value={title}
          onChange={({ target }) => {
            // A title is one line, however it is drawn.
            const words = target.value.replace(/\s*[\r\n]+\s*/g, " ");
            attempt(story, change, (now) => editScene(now, id, { title: words }));
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            event.currentTarget.closest<HTMLElement>("[data-scene]")?.focus();
          }}
        />
      </div>
    </div>
  );
}

function AddHere({ name, onAdd }: { readonly name: string; readonly onAdd: () => void }) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      className={styles.add}
      onClick={(event) => {
        // The new scene is selected, and not the one that this belongs to.
        event.stopPropagation();
        onAdd();
      }}
    >
      <span aria-hidden="true">+</span>
    </button>
  );
}
