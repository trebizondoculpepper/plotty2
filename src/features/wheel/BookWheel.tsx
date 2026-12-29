// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useRef, useState, type MouseEvent } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { sceneTitle } from "../../model/titles.ts";
import { slots, wedges } from "../../model/wheelPlaces.ts";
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
  isBelow,
  middle,
  RING,
  SIZE,
  textPath,
  TRACK,
  wedgePath,
  type Arc,
} from "./geometry.ts";
import { spotOn } from "./drop.ts";
import { Hub } from "./Hub.tsx";
import { LINE, ringLabel, trackLabel, type Label } from "./labels.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { drawThreads } from "./threadLines.ts";
import { RingLabel } from "./RingLabel.tsx";
import { ThreadsPanel } from "./ThreadsPanel.tsx";
import type { FollowedTags } from "./useFollowedTags.ts";
import { WheelThreads } from "./WheelThreads.tsx";
import styles from "./Wheel.module.css";
import { Landing, WheelScene } from "./WheelScene.tsx";
import { withStamps } from "../../model/stamps.ts";
import { onRing, onTrack, roomFor } from "./stampPlaces.ts";
import { WheelStamps } from "./WheelStamps.tsx";

interface BookWheelProps extends ViewProps {
  readonly hasThreads: boolean;
  readonly following: FollowedTags;
}

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function BookWheel(props: BookWheelProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { hasThreads, following, onOpenTag } = props;
  const [said, setSaid] = useState("");
  const isShown = ({ chapter }: Pick<Scene, "chapter">) => isChapterShown(chosenChapters, chapter);
  const scenes = storyOrder(story).filter(isShown);
  const titles = new Map(scenes.map((scene) => [scene.id, sceneTitle(scene)]));
  const stampsOf = (id: string) => scenes.find((scene) => scene.id === id)?.stamps ?? [];
  const colorOf = (id: string) => scenes.find((scene) => scene.id === id)?.color ?? null;
  const colors = quarters(story);
  const measure = useMeasure();
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
    onSelected: props.onSelected,
  });
  const { selected, sceneProps } = selecting;
  const { followed, picked, standOut, tagsOf, toggle, setHovered } = following;
  function link(id: string, tagId: string) {
    const edit = attempt(story, change, (now) => linkTag(now, id, tagId));
    const scene = titles.get(id) ?? "";
    const name = story.tags.find((tag) => tag.id === tagId)?.name ?? "";
    if (edit.ok) setSaid(`${scene} ${edit.story === story ? "already has" : "now has"} ${name}.`);
  }
  const all = wedges(story).map(({ scene, ...arc }) => {
    const title = titles.get(scene) ?? "";
    const place = drawn(arc);
    return { scene, title, arc: place, path: wedgePath(RING, place) };
  });
  // Scenes of other chapters keep their places, so that these don't look empty.
  const [ring, others] = [true, false].map((wanted) =>
    all.filter(({ scene }) => titles.has(scene) === wanted),
  );
  const track = slots(story).map(({ scene, ...arc }) => {
    const title = titles.get(scene) ?? "";
    return { scene, title, arc, path: wedgePath(TRACK, arc) };
  });
  const optionProps = (scene: string, title: string) => ({
    ...sceneProps(scene),
    ...scenePaint(colorOf(scene), colors.get(scene)),
    scene,
    isSelected: selected.includes(scene),
    role: "option",
    "aria-label": withStamps(title, stampsOf(scene)),
    "aria-selected": selected.includes(scene),
    "aria-current": scene === current,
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
  const drawing = useRef<SVGSVGElement>(null);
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
      isShown: (scene) => titles.has(scene),
      chapter:
        story.chapters.find(({ id }) => isShown({ chapter: id }))?.id ?? story.chapters[0].id,
    });
  }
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
          className={styles.wheel}
        >
          {scenes.length === 0 && (
            <p>{others.length === 0 ? "No scenes yet." : "No scenes in the chosen chapters."}</p>
          )}
          <SceneMoves story={story} selected={selected} spotAt={spotAt}>
            <svg
              ref={drawing}
              viewBox={`${-half} ${-half} ${SIZE} ${SIZE}`}
              role="group"
              aria-label="Wheel"
              fontFamily="inherit"
            >
              <path d={bandPath(RING)} fillRule="evenodd" className={styles.ring} />
              <path d={bandPath(TRACK)} fillRule="evenodd" className={styles.track} />
              {others.map(({ scene, path }) => (
                <path key={scene} d={path} className={styles.elsewhere} />
              ))}
              <Hub words={story.hub} measure={measure} hasStages={!hasThreads} />
              {scenes.length > 0 && (
                <g role="listbox" aria-label="Scenes" aria-multiselectable="true">
                  {ring.length > 0 && (
                    <g role="group" aria-label="Placed scenes">
                      {ring.map(({ scene, title, arc, path }) => (
                        <WheelScene key={scene} {...optionProps(scene, title)}>
                          <title>{title}</title>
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
                          <title>{title}</title>
                          <path d={path} />
                          <TrackLabel label={trackLabel(title, arc, measure)} arc={arc} />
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
              <Landing ring={all} track={track} />
            </svg>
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
      <output className={styles.said}>{said}</output>
    </>
  );
}

function TrackLabel({ label, arc }: { readonly label: Label; readonly arc: Arc }) {
  const id = useId();
  const { size, lines } = label;
  // Below the hub the words are the other way up, so that the first line is nearer to it.
  const outwards = isBelow(middle(arc)) ? -1 : 1;
  return lines.map((line, i) => {
    const above = ((lines.length - 1) / 2 - i) * size * LINE;
    const radius = (TRACK.inner + TRACK.outer) / 2 + outwards * (above - size * 0.35);
    return (
      // oxlint-disable-next-line react/no-array-index-key
      <text key={i} fontSize={size} className={styles.around}>
        <path id={`${id}${i}`} d={textPath(radius, arc)} fill="none" />
        <textPath href={`#${id}${i}`} startOffset="50%">
          {line}
        </textPath>
      </text>
    );
  });
}
