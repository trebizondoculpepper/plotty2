// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useRef, type MouseEvent } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder, type SceneSpot } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { bookCircle, slots } from "../../model/wheelPlaces.ts";
import { attempt } from "../../state/attempt.ts";
import { scenePaint } from "../../ui/paint.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { useSelection } from "../../ui/useSelection.ts";
import { Tip } from "../../ui/Tip.tsx";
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
import { spotOn } from "./drop.ts";
import { GuidanceLink, Hub } from "./Hub.tsx";
import { HubStages } from "./HubStages.tsx";
import { StageHint } from "./StageHint.tsx";
import { StageNote } from "./StageNote.tsx";
import { useStages } from "./useStages.ts";
import { GUIDES } from "../../guides.ts";
import { ringLabel, trackLabel } from "./labels.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { drawThreads } from "./threadLines.ts";
import { Rim } from "./Rim.tsx";
import { RingLabel } from "./RingLabel.tsx";
import { ThreadsPanel } from "./ThreadsPanel.tsx";
import type { FollowedTags } from "./useFollowedTags.ts";
import { useTurning } from "./useTurning.ts";
import { WheelThreads } from "./WheelThreads.tsx";
import styles from "./Wheel.module.css";
import { Landing, LandingAt, WheelScene } from "./WheelScene.tsx";
import { withStamps } from "../../model/stamps.ts";
import { onRing, onTrack, roomFor } from "./stampPlaces.ts";
import { WheelStamps } from "./WheelStamps.tsx";
import { divisionOf } from "../../model/storyKind.ts";
import { AddOnWheel } from "./AddOnWheel.tsx";
import { placeOnTrack, placesIn } from "./addPlaces.ts";
import { ScenePreviews, type Edge } from "./ScenePreviews.tsx";
import { usePreviews } from "./usePreviews.ts";
import { useSaid } from "../../ui/useSaid.ts";

interface BookWheelProps extends ViewProps {
  /** What the width of a placed scene stands for. */
  readonly size: SceneSize;
  /** How far it is turned, in degrees from 0 up to 360. */
  readonly turn: number;
  readonly onTurn: (by: number) => void;
  readonly onTurnTo: (turn: number) => void;
  readonly hasThreads: boolean;
  readonly following: FollowedTags;
}

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function BookWheel(props: BookWheelProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { size, turn, onTurn, onTurnTo, hasThreads, following, onOpenTag } = props;
  const [said, setSaid] = useSaid();
  const isShown = ({ chapter }: Pick<Scene, "chapter">) => isChapterShown(chosenChapters, chapter);
  const scenes = storyOrder(story).filter(isShown);
  const titles = new Map(scenes.map((scene) => [scene.id, sceneTitle(scene)]));
  const stampsOf = (id: string) => scenes.find((scene) => scene.id === id)?.stamps ?? [];
  const colorOf = (id: string) => scenes.find((scene) => scene.id === id)?.color ?? null;
  const colors = quarters(story);
  const measure = useMeasure();
  const stages = useStages();
  const guide = story.guide && !hasThreads ? GUIDES[story.guide] : null;
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });
  const { selected, sceneProps } = selecting;
  const previews = usePreviews(story, selected);
  const { followed, picked, standOut, tagsOf, toggle, setHovered } = following;
  function link(id: string, tagId: string) {
    const edit = attempt(story, change, (now) => linkTag(now, id, tagId));
    const scene = titles.get(id) ?? "";
    const name = story.tags.find((tag) => tag.id === tagId)?.name ?? "";
    if (edit.ok) setSaid(`${scene} ${edit.story === story ? "already has" : "now has"} ${name}.`);
  }
  const circle = bookCircle(story, size);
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
    isShown: isShown({ chapter: id }),
  }));
  const track = slots(story).map(({ scene, ...arc }) => {
    const title = titles.get(scene) ?? "";
    return { scene, title, arc, path: wedgePath(TRACK, arc) };
  });
  /** The title, and in words what the width shows. */
  const whole = (id: string, title: string) => {
    const scene = scenes.find((one) => one.id === id);
    return scene ? withSize(title, scene, size) : title;
  };
  const optionProps = (scene: string, title: string) => ({
    ...sceneProps(scene),
    ...scenePaint(colorOf(scene), colors.get(scene)),
    scene,
    isSelected: selected.includes(scene),
    role: "option",
    "aria-label": withStamps(whole(scene, title), stampsOf(scene)),
    "aria-selected": selected.includes(scene),
    "aria-current": scene === current,
    "aria-describedby": previews.describedBy(scene),
    "data-dimmed":
      filter.faded.has(scene) ||
      (standOut.length > 0 && !tagsOf(scene).some((tag) => standOut.includes(tag))),
    onPointerEnter: () => setHovered(tagsOf(scene)),
    onPointerLeave: () => setHovered([]),
    onClick(event: MouseEvent) {
      sceneProps(scene).onClick(event);
      const isPlain = !event.metaKey && !event.ctrlKey && !event.shiftKey;
      if (isPlain) toggle(tagsOf(scene));
    },
  });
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
    const quarter = story.hub.middle[Math.floor(middle(drawn(arc)) / 90)];
    const title = chapterTitle(own, story);
    return story.hub.hidden.includes("middle") ? title : `${title} · ${quarter}`;
  }
  const drawing = useRef<SVGSVGElement>(null);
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
      empty: chapters.filter(({ isEmpty }) => isEmpty),
      isShown: (id) => titles.has(id) || chapters.some((one) => one.chapter === id && one.isShown),
    });
  }
  /** Beside the pointer, since the line alone doesn't name the chapter. */
  function spotWords(spot: SceneSpot) {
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
    ...(isShown({ chapter: null }) ? [placeOnTrack(track)] : []),
  ];
  const half = SIZE / 2;
  return (
    <>
      {hasThreads && followed.length === 0 && (
        <p>
          {story.tags.length === 0
            ? "No tags yet. Tag a scene to follow it here."
            : "Choose a tag in Threads to see it here."}
        </p>
      )}
      {!hasThreads && track.length > 0 && (
        <Tip name="track">
          Drag an unplaced scene from the outer track onto the wheel to place it
        </Tip>
      )}
      {hasThreads && followed.length > 0 && (
        <Tip name="dots">Drag a tag’s dot onto a scene to link them</Tip>
      )}
      <div className={styles.columns} data-panel={hasThreads && followed.length > 0}>
        <SceneActions
          story={story}
          change={change}
          undo={undo}
          selecting={selecting}
          canSplit
          onColor={props.onSceneColor}
          moreItems={({ id }) => [previews.menuItem(id)]}
          className={styles.wheel}
        >
          {scenes.length === 0 && (
            <p>
              {others.length === 0
                ? "No scenes yet."
                : `No scenes in the chosen ${divisionOf(story).many}.`}
            </p>
          )}
          <SceneMoves story={story} selected={selected} spotAt={spotAt} spotWords={spotWords}>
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
                <path d={bandPath(TRACK)} fillRule="evenodd" className={styles.track} />
                <Rim band={RIM} reach={half * 1.12} turn={turn} onTurn={onTurnTo} />
                {others.map(({ scene, path }) => (
                  <path key={scene} d={path} className={styles.elsewhere} />
                ))}
                <ChapterBand story={story} chapters={chapters} measure={measure} />
                <Hub story={story} measure={measure} turn={turn} hasStages={!hasThreads} />
                {scenes.length > 0 && (
                  <g role="listbox" aria-label="Scenes" aria-multiselectable="true">
                    {ring.length > 0 && (
                      <g role="group" aria-label="Placed scenes">
                        {ring.map(({ scene, title, arc, path }) => (
                          <WheelScene key={scene} {...optionProps(scene, title)}>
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
                      <g role="group" aria-label="Unplaced scenes">
                        {track.map(({ scene, title, arc, path }) => (
                          <WheelScene key={scene} {...optionProps(scene, title)}>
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
                {hasThreads && (
                  <WheelThreads
                    threads={drawThreads(followed, ring, track)}
                    picked={picked}
                    standOut={standOut}
                    onToggle={(tag) => toggle([tag])}
                    onHover={(tag) => setHovered(tag === null ? [] : [tag])}
                    onOpenTag={onOpenTag}
                    find={(x, y) => {
                      const place = placeOf(x, y);
                      const element = document
                        .elementFromPoint(x, y)
                        ?.closest<SVGElement>("[data-scene]");
                      const isHere = element && drawing.current?.contains(element);
                      const scene = (isHere && element.dataset.scene) || null;
                      return place && { x: place.x, y: place.y, scene };
                    }}
                    outlineOf={(id) => [...ring, ...track].find(({ scene }) => scene === id)?.path}
                    onLink={link}
                  />
                )}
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
                    <LandingAt spot={spot} ring={all} track={track} chapters={chapters} />
                  )}
                />
                {guide && <HubStages guide={guide} stages={stages} measure={measure} turn={turn} />}
                <GuidanceLink
                  story={story}
                  measure={measure}
                  hasStages={!hasThreads}
                  onGuidance={props.onGuidance}
                />
                <Landing ring={all} track={track} chapters={chapters} />
              </svg>
              {guide && <StageHint guide={guide} stages={stages} drawing={drawing} />}
            </ScenePreviews>
          </SceneMoves>
        </SceneActions>
        {hasThreads && (
          <ThreadsPanel
            threads={followed}
            picked={picked}
            onToggle={(tag) => toggle([tag])}
            onOpenTag={onOpenTag}
          />
        )}
      </div>
      {guide && stages.open !== null && (
        <StageNote guide={guide} stage={stages.open} onStage={stages.show} onClose={stages.close} />
      )}
      <output className={styles.said}>{said}</output>
    </>
  );
}
