// A card has fields and buttons, so a column is a grid of rows, which can be selected.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useContext, useId, type KeyboardEvent, type ReactNode, type Ref } from "react";
import type { Quarter } from "../../model/quarters.ts";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { stampsOf } from "../../model/stamps.ts";
import type { Chapter, Scene } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { ChapterMenuButton } from "../../ui/ChapterMenuButton.tsx";
import { ColorDot } from "../../ui/ColorDot.tsx";
import { ownPaint, scenePaint, type Paint } from "../../ui/paint.ts";
import { placeId } from "../../ui/sceneMoves.ts";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { IdeaLightsContext } from "../../ui/ideaLights.ts";
import { Stamps } from "../../ui/Stamps.tsx";
import {
  useDropEnd,
  useDropLast,
  useMovableChapter,
  useMovableScene,
} from "../../ui/useMovableScene.ts";
import type { Selecting } from "../../ui/useSelection.ts";
import { inspectorHint } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { AddHere } from "./AddHere.tsx";
import styles from "./Overview.module.css";
import look from "./SceneCard.module.css";
import { TitleField } from "./TitleField.tsx";

interface CardsProps extends Pick<ViewProps, "story" | "change" | "current"> {
  readonly selecting: Selecting;
  /** The colour that each placed scene has by its place. */
  readonly colors: ReadonlyMap<string, Quarter>;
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
  readonly onChapterMenu: ViewProps["onChapterMenu"];
}

interface GroupProps {
  readonly name: string;
  readonly isOutside?: boolean;
  readonly children: ReactNode;
}

/** The columns of the book, or those outside it. */
export function Group({ name, isOutside = false, children }: GroupProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} data-outside={isOutside} className={styles.group}>
      <p id={id}>{name}</p>
      <div className={styles.columns}>{children}</div>
    </section>
  );
}

/** A chapter with its scenes, which can be moved as a whole. */
export function ChapterColumn(props: ChapterColumnProps) {
  const { chapter, onFold, onStep, onChapterMenu, ...rest } = props;
  const { moveProps, side, handleRef } = useMovableChapter(chapter.id);
  const title = chapterTitle(chapter, rest.story);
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
        name={title}
        spotAtEnd={{ endOf: chapter.id }}
        paint={ownPaint(chapter.color)}
        headingRef={handleRef}
        heading={
          <>
            <SceneGrip />
            <h2 data-chapter-menu={chapter.id} title={inspectorHint(title, rest.story)}>
              {onFold ? (
                <button
                  type="button"
                  aria-expanded={!rest.isFolded}
                  aria-keyshortcuts="Meta+ArrowLeft Meta+ArrowRight"
                  onClick={onFold}
                  onKeyDown={onKeyDown}
                >
                  {name}
                </button>
              ) : (
                name
              )}
            </h2>
            <IdeaBulb link={{ kind: "chapter", id: chapter.id }} name={title} />
            <ChapterMenuButton id={chapter.id} title={title} onChapterMenu={onChapterMenu} />
            {!rest.isFolded && (
              <ColorDot
                story={rest.story}
                change={rest.change}
                part="chapters"
                id={chapter.id}
                name={title}
                color={chapter.color}
                paint={ownPaint(chapter.color)}
                isSquare
              />
            )}
          </>
        }
      />
    </div>
  );
}

/** The scenes that are in no chapter. */
export function UnplacedColumn({ onFold, ...rest }: ColumnProps & { readonly onFold: () => void }) {
  return (
    <div {...useDropLast()} className={`${styles.place} ${styles.unplaced}`}>
      <Column
        {...rest}
        name="Unplaced"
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
  readonly name: string;
  readonly heading: ReactNode;
  /** What a mouse drags the column by. A finger needs the grip in it. */
  readonly headingRef?: Ref<HTMLElement>;
  readonly paint?: Paint;
  readonly spotAtEnd: { readonly endOf: string | null };
}

function Column(props: AnyColumnProps) {
  const { name, scenes, isFolded, heading, headingRef, paint, spotAtEnd, ...cards } = props;
  const id = useId();
  const { className, ...drop } = useDropEnd(spotAtEnd.endOf);
  return (
    <section
      {...drop}
      aria-labelledby={id}
      data-folded={isFolded}
      data-part="column"
      className={`${styles.column} ${className}`}
    >
      <header ref={headingRef} id={id} {...paint} data-part="heading" className={styles.heading}>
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
          <AddHere
            name={`Add a scene at the end of ${name}`}
            onAdd={() => cards.onAdd(spotAtEnd)}
          />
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
  const { id } = scene;
  const { counts } = useContext(IdeaLightsContext);
  const { moveProps, gripRef } = useMovableScene(id);
  const { className, ...move } = moveProps;
  return (
    <div
      {...selecting.sceneProps(id)}
      {...move}
      role="row"
      aria-label={sceneTitle(scene)}
      aria-describedby={placeId(id)}
      aria-selected={selecting.selected.includes(id)}
      aria-current={id === current}
      {...scenePaint(scene.color, colors.get(id))}
      data-dimmed={faded.has(id)}
      data-part="card"
      className={`${look.card} ${styles.card} ${className}`}
    >
      <div role="gridcell" className={styles.gap}>
        <AddHere
          name={`Add a scene before ${sceneTitle(scene)}`}
          onAdd={() => onAdd({ before: id })}
        />
      </div>
      <div role="gridcell" className={styles.title}>
        <SceneGrip gripRef={gripRef} />
        <TitleField scene={scene} change={change} story={story} onOpen={() => selecting.open(id)} />
      </div>
      {(stampsOf(story, scene).length > 0 || counts.has(id)) && (
        <div role="gridcell" className={styles.stamps}>
          <Stamps story={story} scene={scene} />
          <IdeaBulb link={{ kind: "scene", id: scene.id }} name={sceneTitle(scene)} />
        </div>
      )}
    </div>
  );
}
