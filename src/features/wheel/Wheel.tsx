// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { threads } from "../../model/threads.ts";
import { sceneTitle } from "../../model/titles.ts";
import { slots, wedges } from "../../model/wheelPlaces.ts";
import { attempt } from "../../state/attempt.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { useSelection } from "../../ui/useSelection.ts";
import type { ViewProps } from "../../view.ts";
import {
  alongRadius,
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
import { EditHub } from "./EditHub.tsx";
import { Hub } from "./Hub.tsx";
import { LINE, ringLabel, trackLabel, type Label } from "./labels.ts";
import { measureOnPage } from "../../ui/measure.ts";
import { drawThreads } from "./threadLines.ts";
import { ThreadsPanel } from "./ThreadsPanel.tsx";
import { WheelThreads } from "./WheelThreads.tsx";
import styles from "./Wheel.module.css";
import { Landing, WheelScene } from "./WheelScene.tsx";

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function Wheel(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { tagChoice, pickedTags, onPickTags, onOpenTag } = props;
  const [hasThreads, setHasThreads] = useState(false);
  /** The tags of what the pointer is over. */
  const [hovered, setHovered] = useState<readonly string[]>([]);
  const [said, setSaid] = useState("");
  const isShown = ({ chapter }: Pick<Scene, "chapter">) => isChapterShown(chosenChapters, chapter);
  const scenes = storyOrder(story).filter(isShown);
  const titles = new Map(scenes.map((scene) => [scene.id, sceneTitle(scene)]));
  const colors = quarters(story);
  const measure = useMemo(() => measureOnPage(), []);
  const selecting = useSelection({
    order: scenes.map(({ id }) => id),
    current,
    onCurrent,
    onOpen,
  });
  const { selected, sceneProps } = selecting;
  // Without Threads mode there is nothing to follow.
  const followed = useMemo(
    () =>
      hasThreads
        ? inThreadOrder(threads(story), tagChoice.order).filter((one) => isChosen(tagChoice, one))
        : [],
    [hasThreads, story, tagChoice],
  );
  const picked = followed.map(({ tag }) => tag.id).filter((id) => pickedTags.includes(id));
  const standOut = hovered.length > 0 ? hovered : picked;
  /** The tags of a scene that show. */
  const tagsOf = (id: string) =>
    followed.flatMap(({ tag, scenes: own }) =>
      own.some(({ scene }) => scene.id === id) ? [tag.id] : [],
    );
  /** Picks tags out, or lets them go if all of them were. */
  function toggle(tags: readonly string[]) {
    if (tags.length === 0) return;
    const others = picked.filter((id) => !tags.includes(id));
    onPickTags(tags.every((id) => picked.includes(id)) ? others : [...others, ...tags]);
  }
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
    scene,
    isSelected: selected.includes(scene),
    role: "option",
    "aria-label": title,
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
      <div className={styles.bar}>
        <fieldset aria-label="Story or threads">
          <button type="button" aria-pressed={!hasThreads} onClick={() => setHasThreads(false)}>
            Story
          </button>
          <button type="button" aria-pressed={hasThreads} onClick={() => setHasThreads(true)}>
            Threads
          </button>
        </fieldset>
        {hasThreads && (
          <fieldset aria-label="Tags to follow">
            {followed.length > 0 && (
              <button
                type="button"
                aria-pressed={picked.length === 0}
                onClick={() => onPickTags([])}
              >
                All tags
              </button>
            )}
            {followed.map(({ tag }) => (
              <button
                key={tag.id}
                type="button"
                aria-pressed={picked.includes(tag.id)}
                onClick={() => {
                  if (!picked.includes(tag.id)) toggle([tag.id]);
                  onOpenTag(tag.id);
                }}
              >
                <span className={styles.swatch} style={{ background: tag.color }} />
                {tag.icon} {tag.name}
              </button>
            ))}
          </fieldset>
        )}
        <EditHub story={story} change={change} />
      </div>
      {hasThreads && followed.length === 0 && (
        <p>
          {story.tags.length === 0
            ? "No tags yet. Tag a scene to follow it here."
            : "Choose a tag in Threads to see it here."}
        </p>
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
                        <WheelScene
                          key={scene}
                          {...optionProps(scene, title)}
                          data-quarter={colors.get(scene)}
                        >
                          <title>{title}</title>
                          <path d={path} />
                          <RingLabel label={ringLabel(title, arc, measure)} angle={middle(arc)} />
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

function RingLabel({ label, angle }: { readonly label: Label; readonly angle: number }) {
  const { size, lines, length } = label;
  const { turn, side } = alongRadius(angle);
  const center = side * (RING.outer - 8 - length / 2);
  return (
    <text transform={`rotate(${turn.toFixed(2)})`} fontSize={size}>
      {lines.map((line, i) => (
        // Two lines can have the same words.
        // oxlint-disable-next-line react/no-array-index-key
        <tspan
          key={i}
          x={center.toFixed(2)}
          y={((i - (lines.length - 1) / 2) * size * LINE).toFixed(2)}
        >
          {line}
        </tspan>
      ))}
    </text>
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
