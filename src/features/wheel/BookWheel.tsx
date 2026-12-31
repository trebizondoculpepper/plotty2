// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { placedIn } from "../../model/placement.ts";
import { useLayoutEffect, useRef, useState } from "react";
import {
  isChapterShown,
  moveChapter,
  shownScenes,
  type ChapterSpot,
} from "../../model/chapters.ts";
import { attempt } from "../../state/attempt.ts";
import { chapterOnPage } from "../../ui/chapterOnPage.ts";
import { Said } from "../../ui/Said.tsx";
import { chapterMoveWords } from "../../ui/sceneMoves.ts";
import { useSaid } from "../../ui/useSaid.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder, unplacedMiddles, type SceneSpot } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { nextAngle, toAngle } from "../../model/track.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { bookCircle, slots } from "../../model/wheelPlaces.ts";
import { scenePaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import {
  bandPath,
  drawn,
  middle,
  middleOf,
  RIM,
  RING,
  SIZE,
  TRACK,
  turned,
  wedgePath,
} from "./geometry.ts";
import { ChapterBand } from "./ChapterBand.tsx";
import { CurvedLabel } from "./CurvedLabel.tsx";
import { withSize } from "./sizeWords.ts";
import { chapterSpotOn, spotOn } from "./drop.ts";
import { GuidanceLink, Hub } from "./Hub.tsx";
import { HubPerimeter } from "./HubPerimeter.tsx";
import { HubStages } from "./HubStages.tsx";
import { quarterName } from "./guideWords.ts";
import { StageHint } from "./StageHint.tsx";
import { StageNote } from "./StageNote.tsx";
import { useStages } from "./useStages.ts";
import { GUIDES } from "../../guides.ts";
import { ringLabel, trackLabel } from "./labels.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { Rim } from "./Rim.tsx";
import { RingLabel } from "./RingLabel.tsx";
import { useTurning } from "./useTurning.ts";
import styles from "./Wheel.module.css";
import { useUnit } from "./useUnit.ts";
import { ChapterLanding, Landing, LandingAt, WheelScene } from "./WheelScene.tsx";
import { withStamps } from "../../model/stamps.ts";
import { onRing, onTrack, roomFor } from "./stampPlaces.ts";
import { WheelStamps } from "./WheelStamps.tsx";
import { divisionOf } from "../../model/storyKind.ts";
import { AddOnWheel } from "./AddOnWheel.tsx";
import { ADD_HERE } from "./addPlaces.ts";
import { FreeTrack } from "./FreeTrack.tsx";
import { placeOnTrack, placesIn } from "./addPlaces.ts";
import { ScenePreviews, type Edge } from "./ScenePreviews.tsx";
import { usePreviews } from "./usePreviews.ts";

interface BookWheelProps extends ViewProps {
  /** What the width of a placed scene stands for. */
  readonly size: SceneSize;
  /** How far it is turned, in degrees from 0 up to 360. */
  readonly turn: number;
  readonly onTurn: (by: number) => void;
  readonly onTurnTo: (turn: number) => void;
  /** Opens where a guide to the structure is chosen, and chooses none. */
  readonly onGuidance: () => void;
}

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function BookWheel(props: BookWheelProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { size, turn, onTurn, onTurnTo } = props;
  const isShown = shownScenes(story, chosenChapters);
  const scenes = storyOrder(story).filter(isShown);
  const titles = new Map(scenes.map((scene) => [scene.id, sceneTitle(scene)]));
  const isPlaced = placedIn(story);
  const stampsOf = (id: string) => scenes.find((scene) => scene.id === id)?.stamps ?? [];
  const colorOf = (id: string) => scenes.find((scene) => scene.id === id)?.color ?? null;
  const colors = quarters(story);
  const measure = useMeasure();
  const stages = useStages();
  const guide = story.guide ? GUIDES[story.guide] : null;
  const circle = bookCircle(story, size);
  const waiting = slots(story);
  const selecting = useSelection({
    order: [...circle.scenes, ...waiting].map(({ scene }) => scene).filter((id) => titles.has(id)),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });
  const { selected, sceneProps } = selecting;
  const previews = usePreviews(story, selected);
  const all = circle.scenes.map(({ scene, ...arc }) => {
    const title = titles.get(scene) ?? "";
    const place = turned(drawn(arc), turn);
    return { scene, title, arc: place, path: wedgePath(RING, place) };
  });
  // Scenes of other chapters keep their places, so that these don't look empty.
  const [ring, others] = [true, false].map((wanted) =>
    all.filter(({ scene }) => titles.has(scene) === wanted),
  );
  const chapters = circle.chapters.map(({ chapter: id, isEmpty, ...arc }, i) => ({
    chapter: id,
    title: chapterTitle(story.chapters[i], story),
    color: story.chapters[i].color,
    scenes: story.scenes.filter(({ chapter }) => chapter === id).length,
    isEmpty,
    arc: turned(drawn(arc), turn),
    isShown: isChapterShown(chosenChapters, id),
  }));
  // They turn with the story, so that each stays beside the part that it was put next to.
  const track = waiting.map(({ scene, ...own }) => {
    const title = titles.get(scene) ?? "";
    const arc = turned(own, turn);
    const isInChapter = scenes.some(({ id, chapter }) => id === scene && chapter !== null);
    return { scene, title, arc, isInChapter, path: wedgePath(TRACK, arc) };
  });
  /** The title, and in words what the width shows. */
  const whole = (id: string, title: string) => {
    const scene = scenes.find((one) => one.id === id);
    return scene ? withSize(title, scene, isPlaced(scene) ? size : "equal") : title;
  };
  const optionProps = (scene: string, title: string) => ({
    ...sceneProps(scene),
    ...scenePaint(colorOf(scene), colors.get(scene)),
    scene,
    role: "option",
    "aria-label": withStamps(whole(scene, title), stampsOf(scene)),
    "aria-selected": selected.includes(scene),
    "aria-current": scene === current,
    "aria-describedby": previews.describedBy(scene),
    "data-dimmed": filter.faded.has(scene),
  });
  /** A place on the track is chosen by a scene beside it, for whoever has no pointer. */
  function addHere(id: string, create: (spot: SceneSpot) => void) {
    const placed = circle.scenes.find(({ scene }) => scene === id);
    const arc = placed ? drawn(placed) : waiting.find(({ scene }) => scene === id);
    return {
      label: ADD_HERE,
      isDisabled: !arc,
      run: () => arc && create({ at: toAngle(middle(arc)) }),
    };
  }
  function edgeOf(id: string): Edge | null {
    const placed = ring.find(({ scene }) => scene === id);
    const own = placed ?? track.find(({ scene }) => scene === id);
    // Beside the track, so that the scenes on it stay in sight.
    return own ? { angle: middle(own.arc), radius: (2 * TRACK.outer) / SIZE } : null;
  }
  function placeWords({ id, chapter }: Scene) {
    const own = story.chapters.find((one) => one.id === chapter);
    const arc = circle.scenes.find(({ scene }) => scene === id);
    if (!own || !arc) return "Unplaced";
    const quarter = quarterName(guide, middle(drawn(arc)));
    return [chapterTitle(own, story), ...(quarter ? [quarter] : [])].join(" · ");
  }
  const drawing = useRef<SVGSVGElement>(null);
  const unit = useUnit(drawing, SIZE);
  const [gripLayer, setGripLayer] = useState<SVGGElement | null>(null);
  useTurning(drawing, onTurn);
  /** A point of the window, in the units of the drawing. */
  function placeOf(x: number, y: number) {
    const toWindow = drawing.current?.getScreenCTM();
    return toWindow ? new DOMPoint(x, y).matrixTransform(toWindow.inverse()) : null;
  }
  function spotAt(x: number, y: number) {
    const place = placeOf(x, y);
    if (!place) return null;
    return spotOn(place.x, place.y, {
      ring: all,
      track,
      turn,
      empty: chapters.filter(({ isEmpty }) => isEmpty),
      isShown: (id) => titles.has(id) || chapters.some((one) => one.chapter === id && one.isShown),
    });
  }
  /** Beside the pointer, since the line alone doesn't name the chapter. */
  function spotWords(spot: SceneSpot) {
    if ("at" in spot) return "Unplaced";
    if ("endOf" in spot) {
      const chapter = chapters.find((one) => one.chapter === spot.endOf);
      return chapter ? `Into ${chapter.title}` : "Unplaced";
    }
    const isBefore = "before" in spot;
    const id = isBefore ? spot.before : spot.after;
    const own = story.scenes.find((scene) => scene.id === id)?.chapter ?? null;
    const chapter = chapters.find((one) => one.chapter === own);
    if (!chapter) return "Unplaced";
    const inside = all.filter(({ scene }) =>
      story.scenes.some((one) => one.id === scene && one.chapter === own),
    );
    if (isBefore && inside[0]?.scene === id) return `Start of ${chapter.title}`;
    if (!isBefore && inside.at(-1)?.scene === id) return `End of ${chapter.title}`;
    return `In ${chapter.title}`;
  }
  const [said, setSaid] = useSaid();
  const movedByKeys = useRef<string | null>(null);
  useLayoutEffect(() => {
    // Its band is drawn in another place, and can have lost the focus.
    if (movedByKeys.current !== null) chapterOnPage(movedByKeys.current)?.focus();
    movedByKeys.current = null;
  });
  function move(id: string, spot: ChapterSpot) {
    const edit = attempt(story, change, (now) => moveChapter(now, id, spot));
    if (edit.ok && edit.story !== story) setSaid(chapterMoveWords(edit.story, edit.thing));
  }
  function step(id: string, by: 1 | -1) {
    const next = story.chapters.at(
      Math.max(0, story.chapters.findIndex((one) => one.id === id) + by),
    );
    if (!next || next.id === id) return;
    movedByKeys.current = id;
    move(id, by > 0 ? { after: next.id } : { before: next.id });
  }
  function chapterSpotAt(x: number, y: number, moving: string) {
    const place = placeOf(x, y);
    return place && chapterSpotOn(place.x, place.y, chapters, moving);
  }
  function chapterSpotWords(spot: ChapterSpot) {
    const isBefore = "before" in spot;
    const id = isBefore ? spot.before : spot.after;
    const title = chapters.find(({ chapter }) => chapter === id)?.title ?? "";
    return `${isBefore ? "Before" : "After"} ${title}`;
  }
  const addPlaces = [
    ...chapters
      .filter((one) => one.isShown)
      .flatMap(({ chapter, title, arc }) => {
        const own = new Set(
          story.scenes.filter((one) => one.chapter === chapter).map(({ id }) => id),
        );
        return placesIn({
          chapter,
          title,
          arc,
          scenes: ring.filter(({ scene }) => own.has(scene)),
        });
      }),
    placeOnTrack(turned({ start: nextAngle(unplacedMiddles(story)), width: 0 }, turn).start),
  ];
  const half = SIZE / 2;
  return (
    <>
      <SceneActions
        story={story}
        change={change}
        undo={undo}
        selecting={selecting}
        canSplit
        onJotter={props.onSceneJotter}
        unplacedSpot={(ids) => {
          // Beside the part of the story that they were in.
          const first = circle.scenes.find(({ scene }) => ids.includes(scene));
          return first ? { at: toAngle(middle(drawn(first))) } : { endOf: null };
        }}
        moreItems={({ id }, create) => [previews.menuItem(id), addHere(id, create)]}
        className={styles.wheel}
      >
        {scenes.length === 0 && (
          <p>
            {others.length === 0
              ? "No scenes yet."
              : `No scenes in the chosen ${divisionOf(story).many}.`}
          </p>
        )}
        <SceneMoves
          story={story}
          selected={selected}
          spotAt={spotAt}
          spotWords={spotWords}
          onMoveChapter={move}
          chapterSpotAt={chapterSpotAt}
          chapterSpotWords={chapterSpotWords}
        >
          <ScenePreviews
            story={story}
            previews={previews}
            faded={filter.faded}
            edgeOf={edgeOf}
            placeOf={placeWords}
          >
            <svg
              ref={drawing}
              viewBox={`${-half} ${-half} ${SIZE} ${SIZE}`}
              role="group"
              data-part="wheel"
              aria-label="Wheel"
              fontFamily="inherit"
            >
              <path d={bandPath(RING)} fillRule="evenodd" className={styles.ring} />
              <FreeTrack
                angleAt={(x, y) => {
                  const spot = spotAt(x, y);
                  return spot && "at" in spot ? spot.at : null;
                }}
              />
              <Rim band={RIM} reach={half * 1.12} turn={turn} onTurn={onTurnTo} />
              {others.map(({ scene, path }) => (
                <path key={scene} d={path} className={styles.elsewhere} />
              ))}
              <ChapterBand
                story={story}
                chapters={chapters}
                measure={measure}
                onOpenChapter={props.onOpenChapter}
                onMenu={props.onChapterMenu}
                onStep={step}
              />
              <Hub story={story} measure={measure} />
              {scenes.length > 0 && (
                <g role="listbox" aria-label="Scenes" aria-multiselectable="true">
                  {ring.length > 0 && (
                    <g role="group" aria-label="Placed scenes">
                      {ring.map(({ scene, title, arc, path }) => (
                        <WheelScene
                          key={scene}
                          {...optionProps(scene, title)}
                          arc={arc}
                          isPlaced
                          unit={unit}
                          gripLayer={gripLayer}
                        >
                          <path d={path} />
                          <RingLabel
                            label={ringLabel(title, arc, measure, roomFor(stampsOf(scene), RING))}
                            angle={middle(arc)}
                          />
                          <WheelStamps
                            scene={scene}
                            stamps={stampsOf(scene)}
                            placeOf={onRing(RING, arc)}
                          />
                        </WheelScene>
                      ))}
                    </g>
                  )}
                  {track.length > 0 && (
                    <g role="group" aria-label="Unplaced scenes" data-tour="track">
                      {track.map(({ scene, title, arc, path }) => (
                        <WheelScene
                          key={scene}
                          {...optionProps(scene, title)}
                          arc={arc}
                          isPlaced={false}
                          unit={unit}
                          gripLayer={gripLayer}
                        >
                          <path d={path} />
                          <CurvedLabel
                            label={trackLabel(title, arc, measure)}
                            arc={arc}
                            band={TRACK}
                          />
                          <WheelStamps
                            scene={scene}
                            stamps={stampsOf(scene)}
                            placeOf={onTrack(stampsOf(scene), arc)}
                          />
                        </WheelScene>
                      ))}
                    </g>
                  )}
                </g>
              )}
              {/* Over everything, since a wedge covers half of the edge of the one before it. */}
              {[...ring, ...track].map(
                ({ scene, path }) =>
                  selected.includes(scene) && (
                    <path key={scene} d={path} className={styles.selected} />
                  ),
              )}
              {/* React listens for the focus on it, and Chromium lets Tab stop at what does that. */}
              <g ref={setGripLayer} tabIndex={-1} />
              <AddOnWheel
                label="Add a scene"
                drawing={drawing}
                size={SIZE}
                places={addPlaces}
                radiusOf={({ id, isFree }) =>
                  id === "unplaced" ? middleOf(TRACK) : isFree ? middleOf(RING) : RING.inner
                }
                spotAt={spotAt}
                current={current}
                landing={(spot) => (
                  <LandingAt spot={spot} ring={all} track={track} chapters={chapters} turn={turn} />
                )}
              />
              {guide && (
                <>
                  <HubStages guide={guide} stages={stages} measure={measure} turn={turn} />
                  <HubPerimeter guide={guide} stages={stages} measure={measure} turn={turn} />
                </>
              )}
              <GuidanceLink
                story={story}
                measure={measure}

                onGuidance={props.onGuidance}
              />
              <Landing ring={all} track={track} chapters={chapters} turn={turn} />
              <ChapterLanding chapters={chapters} />
            </svg>
            <Said>{said}</Said>
            {guide && <StageHint guide={guide} stages={stages} drawing={drawing} />}
          </ScenePreviews>
        </SceneMoves>
      </SceneActions>
      {guide && stages.open !== null && (
        <StageNote guide={guide} place={stages.open} onPlace={stages.show} onClose={stages.close} />
      )}
    </>
  );
}
