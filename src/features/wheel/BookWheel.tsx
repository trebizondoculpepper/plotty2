// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { partOf, placedIn } from "../../model/placement.ts";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import {
  isChapterShown,
  moveChapter,
  shownScenes,
  type ChapterPlace,
} from "../../model/chapters.ts";
import { attempt } from "../../state/attempt.ts";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { chapterOnPage } from "../../ui/chapterOnPage.ts";
import { Said } from "../../ui/Said.tsx";
import { chapterAddWords, chapterMoveWords } from "../../ui/sceneMoves.ts";
import { useSaid } from "../../ui/useSaid.ts";
import { quarters } from "../../model/quarters.ts";
import { ringMiddles, storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import { addChapter, type Scene } from "../../model/story.ts";
import { toAngle } from "../../model/track.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { chapterPlace, chapterTitle, sceneTitle } from "../../model/titles.ts";
import { bookCircle, outerRing, type OuterRing } from "../../model/wheelPlaces.ts";
import { scenePaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { isEmptyPlace, useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import {
  bandPath,
  CHAPTERS,
  drawn,
  middle,
  middleOf,
  STORY_RIM,
  UNPLACED_RIM,
  RING,
  SIZE,
  SIZE_OF_BOOK,
  TRACK,
  TRACK_CHAPTERS,
  TRACK_SCENES,
  turned,
  wedgePath,
  type Arc,
} from "./geometry.ts";
import { BandPart, ChapterBand } from "./ChapterBand.tsx";
import { CurvedLabel } from "./CurvedLabel.tsx";
import { withSize } from "./sizeWords.ts";
import { chapterSpotOn, spotOn } from "./drop.ts";
import { GuidanceLink, Hub } from "./Hub.tsx";
import { HubPerimeter } from "./HubPerimeter.tsx";
import { HubStages } from "./HubStages.tsx";
import { quarterName } from "./guideWords.ts";
import { StageHint } from "./StageHint.tsx";
import { adviceId } from "../../model/guide.ts";
import { AdviceContext } from "../../ui/advice.ts";
import { useStages } from "./useStages.ts";
import { GUIDES } from "../../guides.ts";
import { ringLabel, trackLabel } from "./labels.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { Rim, type Hold } from "./Rim.tsx";
import { RingLabel } from "./RingLabel.tsx";
import { IdeaLightsContext, withIdeas } from "../../ui/ideaLights.ts";
import type { Turns } from "../../storage/screens.ts";
import { besideOnTrack, turnBoth, turnPart } from "./turns.ts";
import { useChapterSelection } from "./useChapterSelection.ts";
import { useTurning } from "./useTurning.ts";
import { count } from "../../reports/reports.ts";
import styles from "./Wheel.module.css";
import { gripRoom, useFinger } from "./grip.ts";
import { useUnit } from "./useUnit.ts";
import { ChapterLanding, Landing, LandingAt, WheelScene } from "./WheelScene.tsx";
import { stampsOf as stampsOn, withStamps } from "../../model/stamps.ts";
import { besideBulb, bulbOnRing, bulbOnTrack, onRing, onTrack, roomFor } from "./stampPlaces.ts";
import { WheelBulb } from "./WheelBulb.tsx";
import { WheelStamps } from "./WheelStamps.tsx";
import { divisionOf } from "../../model/storyKind.ts";
import { AddOnWheel } from "./AddOnWheel.tsx";
import { FreeTrack } from "./FreeTrack.tsx";
import { ADD_HERE, NEW_CHAPTER, placesIn, placesOnTrack } from "./addPlaces.ts";
import { ScenePreviews, type Edge } from "./ScenePreviews.tsx";
import { usePreviews } from "./usePreviews.ts";

/** How wide what is dragged is at least where there is room, in pixels. */
const FINGER = 24;

const BOTH = "With Shift, both turn.";

const NO_TRACK: OuterRing = { scenes: [], groups: [] };

interface BookWheelProps extends ViewProps {
  /** What the width of a placed scene stands for. */
  readonly size: SceneSize;
  readonly turns: Turns;
  /** Whether the outer track shows, with all that is unplaced. */
  readonly hasUnplaced: boolean;
  readonly onTurn: (by: number) => void;
  readonly onInterrupt?: (() => void) | undefined;
  readonly onTurnTo: (change: (now: Turns) => Turns) => void;
  /** Opens where a guide to the structure is chosen, and chooses none. */
  readonly onGuidance: () => void;
}

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function BookWheel(props: BookWheelProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { size, turns, hasUnplaced, onTurn, onTurnTo } = props;
  const isShown = shownScenes(story, chosenChapters);
  const scenes = storyOrder(story).filter(isShown);
  const titles = new Map(scenes.map((scene) => [scene.id, sceneTitle(scene)]));
  const isPlaced = placedIn(story);
  const stampsOf = (id: string) => {
    const own = scenes.find((scene) => scene.id === id);
    return own ? stampsOn(story, own) : [];
  };
  const { counts } = useContext(IdeaLightsContext);
  const linksOf = (id: string) => counts.get(id) ?? 0;
  const bulbOf = (id: string, arc: Arc) => (linksOf(id) > 0 ? bulbOnRing(RING, arc) : null);
  const colorOf = (id: string) => scenes.find((scene) => scene.id === id)?.color ?? null;
  const colors = quarters(story);
  const measure = useMeasure();
  const openAdvice = useContext(AdviceContext);
  const stages = useStages((place) => story.guide && openAdvice(adviceId(story.guide, place)));
  const guide = story.guide ? GUIDES[story.guide] : null;
  const circle = bookCircle(story, size);
  const outer = outerRing(story);
  const { scenes: waiting, groups } = hasUnplaced ? outer : NO_TRACK;
  const isAllHidden =
    !hasUnplaced && scenes.length > 0 && circle.scenes.length === 0 && outer.scenes.length > 0;
  const selecting = useSelection({
    order: [...circle.scenes, ...waiting].map(({ scene }) => scene).filter((id) => titles.has(id)),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });
  const { selected, sceneProps } = selecting;
  const previews = usePreviews(
    story,
    selected,
    (id) => hasUnplaced || circle.scenes.some(({ scene }) => scene === id),
  );
  const all = circle.scenes.map(({ scene, ...arc }) => {
    const title = titles.get(scene) ?? "";
    const place = turned(drawn(arc), turns.story);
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
    arc: turned(drawn(arc), turns.story),
    isShown: isChapterShown(chosenChapters, id),
  }));
  // One chapter with scenes needs no band to tell it from others. An empty one has nothing else.
  const hasOuterBands = groups.length > 1 || groups.some(({ isEmpty }) => isEmpty);
  const trackBand = hasOuterBands ? TRACK_SCENES : TRACK;
  const track = waiting.map(({ scene, ...own }) => {
    const title = titles.get(scene) ?? "";
    const arc = turned(own, turns.unplaced);
    const isInChapter = scenes.some(({ id, chapter }) => id === scene && chapter !== null);
    return { scene, title, arc, isInChapter, path: wedgePath(trackBand, arc) };
  });
  const outside = groups.flatMap(({ chapter: id, isEmpty, parts }) => {
    const chapter = story.unplacedChapters.find((one) => one.id === id);
    if (!chapter) return [];
    const [arc, ...otherArcs] = parts.map((part) => turned(part, turns.unplaced));
    return {
      chapter: chapter.id,
      title: chapterTitle(chapter, story),
      color: chapter.color,
      scenes: story.scenes.filter((scene) => scene.chapter === id).length,
      ...{ isEmpty, arc, otherArcs, isShown: true },
    };
  });
  const choosing = useChapterSelection({
    order: [
      ...(chapters.length > 1 ? chapters.filter((one) => one.isShown) : []).map(
        ({ chapter }) => chapter,
      ),
      // In the order of the lists, wherever they stand on the track.
      ...(hasOuterBands ? story.unplacedChapters : []).map(({ id }) => id),
    ],
    hasScenes: selected.length > 0,
    onClearScenes: selecting.clear,
    menu: props.chapterMenu,
    several: props.severalChapters,
    onSelected: props.onSelectedChapters,
  });
  const waitingChapters = outside.filter(({ isEmpty }) => isEmpty);
  const loose = groups.find(({ chapter }) => chapter === null)?.parts ?? [];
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
    "aria-label": withIdeas(withStamps(whole(scene, title), stampsOf(scene)), linksOf(scene)),
    "aria-selected": selected.includes(scene),
    "aria-current": scene === current,
    "aria-describedby": previews.describedBy(scene),
    "data-dimmed": filter.faded.has(scene),
  });
  /** A place on the track is chosen by a scene beside it, for whoever has no pointer. */
  function addHere(id: string, create: (spot: SceneSpot) => void) {
    const placed = circle.scenes.find(({ scene }) => scene === id);
    const own = waiting.find(({ scene }) => scene === id);
    const at = placed ? outsideOf(placed) : own && toAngle(middle(own));
    return {
      label: ADD_HERE,
      isDisabled: at === undefined,
      run: () => at !== undefined && create({ at }),
    };
  }
  /** The place on the track that is seen beside a scene of the ring. */
  function outsideOf(arc: Arc): number {
    return toAngle(besideOnTrack(middle(drawn(arc)), turns));
  }
  const drawnSize = hasUnplaced ? SIZE : SIZE_OF_BOOK;
  function edgeOf(id: string): Edge | null {
    const placed = ring.find(({ scene }) => scene === id);
    const own = placed ?? track.find(({ scene }) => scene === id);
    // Beside the track, so that the scenes on it stay in sight.
    return own
      ? {
          angle: middle(own.arc),
          radius: (2 * (hasUnplaced ? TRACK : STORY_RIM).outer) / drawnSize,
        }
      : null;
  }
  function placeWords({ id, chapter }: Scene) {
    const own = story.chapters.find((one) => one.id === chapter);
    const arc = circle.scenes.find(({ scene }) => scene === id);
    if (!own || !arc) return chapterPlace(story, chapter);
    const quarter = quarterName(guide, middle(drawn(arc)));
    return [chapterTitle(own, story), ...(quarter ? [quarter] : [])].join(" · ");
  }
  const drawing = useRef<SVGSVGElement>(null);
  const unit = useUnit(drawing, drawnSize);
  const grip = gripRoom(RING, unit, useFinger());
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
    const spot = spotOn(place.x, place.y, {
      ring: all,
      track,
      waiting: waitingChapters,
      turn: turns.unplaced,
      empty: chapters.filter(({ isEmpty }) => isEmpty),
      isShown: (id) => titles.has(id) || chapters.some((one) => one.chapter === id && one.isShown),
    });
    return spot && "at" in spot && !hasUnplaced ? null : spot;
  }
  /** Beside the pointer, since the line alone doesn't name the chapter. */
  function spotWords(spot: SceneSpot) {
    if ("at" in spot) return "Unplaced";
    if ("endOf" in spot) {
      const chapter = chapters.find((one) => one.chapter === spot.endOf);
      return chapter ? `Into ${chapter.title}` : chapterPlace(story, spot.endOf);
    }
    const isBefore = "before" in spot;
    const id = isBefore ? spot.before : spot.after;
    const own = story.scenes.find((scene) => scene.id === id)?.chapter ?? null;
    const chapter = chapters.find((one) => one.chapter === own);
    if (!chapter) return chapterPlace(story, own);
    const inside = all.filter(({ scene }) =>
      story.scenes.some((one) => one.id === scene && one.chapter === own),
    );
    if (isBefore && inside[0]?.scene === id) return `Start of ${chapter.title}`;
    if (!isBefore && inside.at(-1)?.scene === id) return `End of ${chapter.title}`;
    return `In ${chapter.title}`;
  }
  const [said, setSaid] = useSaid();
  const movedChapter = useRef<string | null>(null);
  useLayoutEffect(() => {
    // Its band is drawn in another place, and can have lost the focus.
    const id = movedChapter.current;
    movedChapter.current = null;
    if (id === null) return;
    // A chapter that is alone in its ring has no band.
    const first = story.scenes.find(({ chapter }) => chapter === id)?.id;
    (chapterOnPage(id) ?? (first === undefined ? null : sceneOnPage(first)))?.focus();
  });
  function move(id: string, spot: ChapterPlace) {
    const edit = attempt(story, change, (now) => moveChapter(now, id, spot));
    if (!edit.ok || edit.story === story) return;
    setSaid(chapterMoveWords(edit.story, edit.thing));
    movedChapter.current = id;
    // Among chosen chapters, one that comes into the book shows too.
    if (partOf(story, id) !== "chapters" && partOf(edit.story, id) === "chapters") {
      props.onShowChapter(id);
    }
  }
  function step(id: string, by: 1 | -1) {
    const list = story[partOf(story, id) ?? "chapters"];
    const next = list.at(Math.max(0, list.findIndex((one) => one.id === id) + by));
    if (!next || next.id === id) return;
    move(id, by > 0 ? { after: next.id } : { before: next.id });
  }
  /** An unplaced chapter that was just made, until the page shows it. */
  const addedChapter = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = addedChapter.current;
    if (id === null) return;
    addedChapter.current = null;
    // It gets the focus back when its Inspector closes.
    chapterOnPage(id)?.focus();
    props.onOpenChapter(id);
  });
  const { one, One, Many, many } = divisionOf(story);
  function createChapter() {
    const edit = attempt(story, change, (now) => ({
      ok: true,
      ...addChapter(now, { title: `New ${one}` }, "unplacedChapters"),
    }));
    if (!edit.ok) return;
    setSaid(chapterAddWords(edit.story, edit.thing));
    addedChapter.current = edit.thing.id;
  }
  function chapterSpotAt(x: number, y: number, moving: string) {
    const place = placeOf(x, y);
    const onTrack = { chapters: outside, turn: turns.unplaced };
    const spot = place && chapterSpotOn(place.x, place.y, chapters, onTrack, moving);
    return spot && "at" in spot && !hasUnplaced ? null : spot;
  }
  function chapterSpotWords(spot: ChapterPlace): string {
    if (!("before" in spot || "after" in spot)) {
      const beside = "at" in spot && spot.beside && chapterSpotWords(spot.beside);
      return beside ? `Unplaced, ${beside[0].toLowerCase()}${beside.slice(1)}` : "Unplaced";
    }
    const isBefore = "before" in spot;
    const id = isBefore ? spot.before : spot.after;
    const title = [...chapters, ...outside].find(({ chapter }) => chapter === id)?.title ?? "";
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
    ...(hasUnplaced ? placesOnTrack(ringMiddles(story), one, { turn: turns.unplaced, unit }) : []),
  ];
  const landingProps = {
    ring: all,
    track,
    chapters,
    waiting: waitingChapters,
    turn: turns.unplaced,
  };
  const bandProps = {
    ...{ story, measure, selecting: choosing, onOpenChapter: props.onOpenChapter },
    ...{ onMenu: props.onChapterMenu, onStep: step },
  };
  /** Each step of a drag begins from how the wheel was turned before it. */
  const holdBoth = (): Hold => ({
    turnBy: (by) => onTurnTo(() => turnBoth(turns, by)),
    cancel: () => onTurnTo(() => turns),
  });
  const holdPart =
    (part: keyof Turns) =>
    (withShift: boolean): Hold => {
      if (withShift && hasUnplaced) return { ...holdBoth(), onDone: () => count("wheel.both") };
      // The other one can turn meanwhile, such as by a swipe, and keeps that.
      const turnBy = (by: number) =>
        onTurnTo((now) => ({ ...now, [part]: turnPart(turns, part, by)[part] }));
      return { turnBy, cancel: () => turnBy(0) };
    };
  const half = drawnSize / 2;
  /** Where the ring that turns what is unplaced ends for a pointer, and the corners begin. */
  const edge = Math.max(half, TRACK.outer + FINGER * unit);
  return (
    <>
      <SceneActions
        story={story}
        change={change}
        undo={undo}
        selecting={{
          ...selecting,
          areaProps: {
            ...selecting.areaProps,
            onClick(event) {
              selecting.areaProps.onClick(event);
              if (isEmptyPlace(event.target)) choosing.clear();
            },
          },
        }}
        others={
          choosing.last === null
            ? null
            : {
                label: `${One} actions`,
                isOpen: props.chapterMenu !== null,
                open: (x, y) => choosing.last !== null && props.onChapterMenu(choosing.last, x, y),
              }
        }
        canSplit
        onJotter={props.onSceneJotter}
        unplacedSpot={(ids) => {
          // Beside where they were seen in the ring.
          const first = circle.scenes.find(({ scene }) => ids.includes(scene));
          return first ? { at: outsideOf(first) } : { endOf: null };
        }}
        moreItems={({ id }, create) => [
          previews.menuItem(id),
          // What it adds wouldn’t show.
          ...(hasUnplaced ? [addHere(id, create)] : []),
        ]}
        className={styles.wheel}
      >
        {scenes.length === 0 && (
          <p>{others.length === 0 ? "No scenes yet." : `No scenes in the chosen ${many}.`}</p>
        )}
        {isAllHidden && (
          <p>No placed scenes. “Show unplaced ring” in View options shows the others.</p>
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
              onPointerDownCapture={props.onInterrupt}
              viewBox={`${-half} ${-half} ${drawnSize} ${drawnSize}`}
              role="group"
              data-part="wheel"
              aria-label="Wheel"
              fontFamily="inherit"
            >
              <path d={bandPath(RING)} fillRule="evenodd" className={styles.ring} />
              {hasUnplaced && (
                <>
                  <FreeTrack
                    angleAt={(x, y) => {
                      const spot = spotAt(x, y);
                      return spot && "at" in spot ? spot.at : null;
                    }}
                    chapterItem={{ label: `Add unplaced ${one}`, run: createChapter }}
                  />
                  <Rim
                    turns="both rings"
                    reach={{ inner: edge, outer: Math.max(half * 1.12, edge + FINGER * unit) }}
                    turn={turns.story}
                    onHold={holdBoth}
                  />
                  <Rim
                    turns="what is unplaced"
                    band={UNPLACED_RIM}
                    reach={{ inner: TRACK.outer, outer: edge }}
                    turn={turns.unplaced}
                    withShift={BOTH}
                    onHold={holdPart("unplaced")}
                  />
                </>
              )}
              <Rim
                turns="the story"
                band={STORY_RIM}
                reach={{
                  inner: (chapters.length > 1 ? CHAPTERS : RING).outer,
                  // Without the track, all round the wheel turns the story.
                  outer: hasUnplaced ? TRACK.inner : half * 1.12,
                }}
                turn={turns.story}
                {...(hasUnplaced && { withShift: BOTH })}
                onHold={holdPart("story")}
              />
              {others.map(({ scene, path }) => (
                <path key={scene} d={path} className={styles.elsewhere} />
              ))}
              {chapters.length > 1 ? (
                <ChapterBand
                  {...bandProps}
                  name={Many}
                  chapters={chapters}
                  band={CHAPTERS}
                  scenesBand={RING}
                />
              ) : (
                chapters[0].isEmpty && (
                  <path d={bandPath(RING)} fillRule="evenodd" className={styles.emptyChapter} />
                )
              )}
              {hasOuterBands && outside.length > 0 && (
                <ChapterBand
                  {...bandProps}
                  name={`Unplaced ${many}`}
                  prefix="Unplaced: "
                  chapters={outside}
                  band={TRACK_CHAPTERS}
                  scenesBand={TRACK_SCENES}
                />
              )}
              {hasOuterBands && (
                // The description of each scene says it.
                <g aria-hidden="true" data-band="" className={styles.loose}>
                  {loose.map((part) => (
                    <BandPart
                      key={part.start}
                      title="Unplaced"
                      arc={turned(part, turns.unplaced)}
                      band={TRACK_CHAPTERS}
                      measure={measure}
                    />
                  ))}
                </g>
              )}
              <Hub story={story} measure={measure} />
              {ring.length + track.length > 0 && (
                <g role="listbox" aria-label="Scenes" aria-multiselectable="true">
                  {ring.length > 0 && (
                    <g role="group" aria-label="Placed scenes">
                      {ring.map(({ scene, title, arc, path }) => {
                        const bulb = bulbOf(scene, arc);
                        const label = ringLabel(title, arc, measure, roomFor(RING, bulb));
                        return (
                          <WheelScene
                            key={scene}
                            {...optionProps(scene, title)}
                            arc={arc}
                            isPlaced
                            unit={unit}
                            gripLayer={gripLayer}
                          >
                            <path d={path} />
                            <RingLabel label={label} angle={middle(arc)} />
                            <WheelStamps
                              scene={scene}
                              row={onRing(stampsOf(scene), RING, arc, label, grip)}
                            />
                            <WheelBulb link={{ kind: "scene", id: scene }} place={bulb} />
                          </WheelScene>
                        );
                      })}
                    </g>
                  )}
                  {track.length > 0 && (
                    <g role="group" aria-label="Unplaced scenes" data-tour="track">
                      {track.map(({ scene, title, arc, path }) => {
                        const bulb = linksOf(scene) > 0 ? bulbOnTrack(stampsOf(scene), arc) : null;
                        const room = bulb ? besideBulb(arc, bulb) : arc;
                        return (
                          <WheelScene
                            key={scene}
                            {...optionProps(scene, title)}
                            arc={arc}
                            isPlaced={false}
                            trackBand={trackBand}
                            unit={unit}
                            gripLayer={gripLayer}
                          >
                            <path d={path} />
                            <CurvedLabel
                              label={trackLabel(title, room, measure, trackBand)}
                              arc={room}
                              band={trackBand}
                            />
                            <WheelStamps scene={scene} row={onTrack(stampsOf(scene), arc)} />
                            <WheelBulb link={{ kind: "scene", id: scene }} place={bulb} />
                          </WheelScene>
                        );
                      })}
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
                size={drawnSize}
                places={addPlaces}
                radiusOf={({ id, isFree }) =>
                  id === "unplaced" || id === NEW_CHAPTER
                    ? middleOf(TRACK)
                    : isFree
                      ? middleOf(RING)
                      : RING.inner
                }
                onAddChapter={createChapter}
                spotAt={spotAt}
                current={current}
                landing={(spot) => <LandingAt {...landingProps} spot={spot} />}
              />
              {guide && (
                <>
                  <HubStages guide={guide} stages={stages} measure={measure} turn={turns.story} />
                  <HubPerimeter
                    guide={guide}
                    stages={stages}
                    measure={measure}
                    turn={turns.story}
                  />
                </>
              )}
              <GuidanceLink
                story={story}
                measure={measure}

                onGuidance={props.onGuidance}
              />
              <Landing {...landingProps} />
              <ChapterLanding chapters={chapters} turn={turns.unplaced} />
            </svg>
            <Said>{said}</Said>
            {guide && <StageHint guide={guide} stages={stages} drawing={drawing} />}
          </ScenePreviews>
        </SceneMoves>
      </SceneActions>
    </>
  );
}
