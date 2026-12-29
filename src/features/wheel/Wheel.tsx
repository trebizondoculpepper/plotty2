// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useMemo, useRef } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { quarters } from "../../model/quarters.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { slots, wedges } from "../../model/wheelPlaces.ts";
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
import styles from "./Wheel.module.css";
import { Landing, WheelScene } from "./WheelScene.tsx";

/** The whole story as a circle: placed scenes in the ring, and the others on the track round it. */
export function Wheel(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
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
    "data-dimmed": filter.faded.has(scene),
  });
  const drawing = useRef<SVGSVGElement>(null);
  function spotAt(x: number, y: number) {
    const toWindow = drawing.current?.getScreenCTM();
    if (!toWindow) return null;
    const place = new DOMPoint(x, y).matrixTransform(toWindow.inverse());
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
      <EditHub story={story} change={change} />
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
            <Hub words={story.hub} measure={measure} />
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
            <Landing ring={all} track={track} />
          </svg>
        </SceneMoves>
      </SceneActions>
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
