// A small panel holds more than the words of an option.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useLayoutEffect, useRef, useState } from "react";
import { shownScenes } from "../../model/chapters.ts";
import { pictureWords } from "../../model/pictures.ts";
import { placedIn } from "../../model/placement.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import { sceneWhere } from "../../model/scenePlace.ts";
import type { Picture } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { scenePaint } from "../../ui/paint.ts";
import { Said } from "../../ui/Said.tsx";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { useSaid } from "../../ui/useSaid.ts";
import { useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import look from "./SceneCard.module.css";
import styles from "./Storyboard.module.css";

/** The scenes of the storyboard, and which of them the large panel shows. */
interface Shown {
  readonly ids: readonly string[];
  readonly at: number;
}

/**
 * Where the scene is that shows once the shown one isn't chosen any more. If it went, that is the
 * one after the last that went with it, or else the one before, which also gets the focus.
 */
function inPlaceOf({ ids, at }: Shown, now: readonly string[]): number {
  // None was chosen yet.
  if (ids.length === 0) return 0;
  const same = now.indexOf(ids[at]);
  if (same >= 0) return same;
  const gone = ids.findLastIndex((id) => !now.includes(id));
  const next = ids.slice(gone + 1).find((id) => now.includes(id));
  return next === undefined ? Math.max(0, now.length - 1) : now.indexOf(next);
}

/**
 * The story as it unfolds, one scene at a time, each with the picture that stands for it or else
 * its words. It only shows what is there: nothing is made, sent or charged.
 */
export function Storyboard(props: ViewProps) {
  const { story, change, undo, current, onCurrent, onOpen } = props;
  const isPlaced = placedIn(story);
  const isChosen = shownScenes(story, props.chosenChapters);
  const scenes = storyOrder(story).filter((scene) => isPlaced(scene) && isChosen(scene));
  const unplaced = story.scenes.filter((scene) => !isPlaced(scene)).length;
  const pictures = new Map<string, Picture>(
    story.pictures.filter(({ standsForScene }) => standsForScene).map((each) => [each.of, each]),
  );
  const colors = quarters(story);
  const [said, setSaid] = useSaid();
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });

  // When the scene goes, such as with "Delete", the one that comes in its place shows.
  const found = scenes.findIndex(({ id }) => id === current);
  const [last, setLast] = useState<Shown>({ ids: [], at: 0 });
  const ids = scenes.map(({ id }) => id);
  if (found >= 0 && (found !== last.at || ids.join() !== last.ids.join())) {
    setLast({ ids, at: found });
  }
  const at = found >= 0 ? found : inPlaceOf(last, ids);
  const scene = scenes.at(at);
  const picture = scene && pictures.get(scene.id);

  const strip = useRef<HTMLDivElement>(null);
  const shown = scene?.id;
  useLayoutEffect(() => {
    const small = strip.current?.querySelector<HTMLElement>("[aria-current='true']");
    if (!strip.current || !small) return;
    // Only the strip scrolls, and the page stays where it is.
    strip.current.scrollLeft =
      small.offsetLeft - (strip.current.clientWidth - small.offsetWidth) / 2;
  }, [shown, at]);

  function step(by: 1 | -1) {
    const next = scenes[at + by];
    if (!next) return;
    selecting.select(next.id);
    setSaid(
      `Scene ${at + by + 1} of ${scenes.length}: ${sceneTitle(next)}. ${
        pictures.has(next.id) ? "With a picture." : "Words only."
      }`,
    );
  }

  return (
    <SceneActions
      story={story}
      change={change}
      undo={undo}
      selecting={selecting}
      onJotter={props.onSceneJotter}
      className={styles.view}
    >
      {scene ? (
        <>
          <div className={styles.steps} data-storyboard>
            <button type="button" aria-disabled={at === 0} onClick={() => step(-1)}>
              Previous scene
            </button>
            <button type="button" aria-disabled={at === scenes.length - 1} onClick={() => step(1)}>
              Next scene
            </button>
            <span className={styles.at}>
              Scene {at + 1} of {scenes.length}
            </span>
          </div>
          <div
            ref={strip}
            role="listbox"
            aria-label="Scenes of the storyboard"
            aria-multiselectable="true"
            aria-orientation="horizontal"
            className={styles.strip}
          >
            {scenes.map((each) => {
              const own = pictures.get(each.id);
              return (
                <div
                  key={each.id}
                  {...selecting.sceneProps(each.id)}
                  role="option"
                  aria-selected={selecting.selected.includes(each.id)}
                  aria-current={each.id === scene.id}
                  aria-describedby={placeId(each.id)}
                  data-dimmed={props.filter.faded.has(each.id)}
                  {...scenePaint(each.color, colors.get(each.id))}
                  className={`${look.card} ${styles.small}`}
                >
                  {/* The large panel says what it shows. */}
                  {own && <img src={own.image} alt="" draggable={false} />}
                  <span>{sceneTitle(each)}</span>
                </div>
              );
            })}
          </div>
          <section
            aria-label="Storyboard"
            data-pictured={picture !== undefined}
            className={styles.panel}
          >
            {picture && <img src={picture.image} alt={pictureWords(picture)} />}
            <div className={styles.words}>
              <h2>{sceneTitle(scene)}</h2>
              <p>
                {sceneWhere(story, scene)}
                {props.filter.faded.has(scene.id) && ". Left out by the filter"}
              </p>
              {scene.precis === "" ? <p>No précis yet.</p> : <FormattedText text={scene.precis} />}
              <button type="button" onClick={() => selecting.open(scene.id)}>
                Open
              </button>
            </div>
          </section>
        </>
      ) : (
        <p>No scenes to show.</p>
      )}
      {unplaced > 0 && (
        <p className={styles.note}>
          {unplaced === 1
            ? "1 unplaced scene isn’t in the storyboard."
            : `${unplaced} unplaced scenes aren’t in the storyboard.`}
        </p>
      )}
      <ScenePlaces story={story} faded={props.filter.faded} />
      <Said>{said}</Said>
    </SceneActions>
  );
}
