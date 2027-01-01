import { useRef, useState } from "react";
import { shownScenes } from "../../model/chapters.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { sceneTitle } from "../../model/titles.ts";
import { bookCircle, outerRing } from "../../model/wheelPlaces.ts";
import type { ViewProps } from "../../view.ts";
import { drawn, into, middle, onCircle, type Arc } from "./geometry.ts";
import type { Turns } from "../../storage/screens.ts";
import { count } from "../../reports/reports.ts";
import { turnBoth } from "./turns.ts";
import { useIdle } from "./useIdle.ts";
import styles from "./Wheel.module.css";

interface TurningProps extends Pick<ViewProps, "story" | "chosenChapters" | "current"> {
  readonly size: SceneSize;
  readonly turns: Turns;
  readonly onTurn: (turns: Turns) => void;
  /** It keeps its room then, so that the page gets no shorter and the wheel stays where it is. */
  readonly isHidden: boolean;
  /** Takes the box away. With a pointer, the page should stay where it is. */
  readonly onHide: (withPointer: boolean) => void;
}

/** A scene of one of the two parts, while that isn't turned. */
interface Place {
  readonly id: string;
  readonly title: string;
  readonly part: keyof Turns;
  /** Its share of the circle. In the story, these have no gap at the top. */
  readonly arc: Arc;
  /** The middle of it as it is drawn. */
  readonly at: number;
}

/** What turns both without dragging, which Shift does on the rings. */
const STEPS = [
  { by: -15, way: "counterclockwise", sign: "↺" },
  { by: 15, way: "clockwise", sign: "↻" },
] as const;

const shown = (degrees: number) => Math.round(degrees) % 360;

const isSame = (one: Turns | null, other: Turns) =>
  one !== null && one.story === other.story && one.unplaced === other.unplaced;

/**
 * Turns the two parts of the wheel of the whole story, each on its own, which changes nothing in the
 * story. Left alone, it lets the wheel behind it through.
 */
export function Turning(props: TurningProps) {
  const { story, chosenChapters, current, size, turns, onTurn, isHidden, onHide } = props;
  const box = useRef<HTMLDivElement>(null);
  const isIdle = useIdle(box, turns);
  /** What the buttons for both came to, which is said while it is so. */
  const [turned, setTurned] = useState<Turns | null>(null);
  const [brought, setBrought] = useState<string | null>(null);
  const isShown = shownScenes(story, chosenChapters);
  const placeOf = (part: keyof Turns, id: string, arc: Arc, at: number): readonly Place[] => {
    const scene = story.scenes.find((one) => one.id === id);
    return scene && isShown(scene) ? [{ id, title: sceneTitle(scene), part, arc, at }] : [];
  };
  const places = [
    ...bookCircle(story, size).scenes.flatMap(({ scene, ...arc }) =>
      placeOf("story", scene, arc, middle(drawn(arc))),
    ),
    ...outerRing(story).scenes.flatMap(({ scene, ...arc }) =>
      placeOf("unplaced", scene, arc, middle(arc)),
    ),
  ];
  const topOf = (part: keyof Turns) =>
    places.find((one) => one.part === part && into(one.arc, -turns[part]) < one.arc.width)?.title;
  const chosen = places.find(({ id }) => id === current);
  // The scene can have moved since, also to the other part.
  const atTop = places.find(({ id, part, at }) => id === brought && turns[part] === onCircle(-at));
  return (
    <div ref={box} data-corner data-idle={isIdle} data-hidden={isHidden} className={styles.corner}>
      <fieldset aria-label="Turning">
        <Part
          name="Story"
          turn={turns.story}
          top={topOf("story")}
          onTurn={(to) => onTurn({ ...turns, story: to })}
        />
        <Part
          name="Unplaced"
          turn={turns.unplaced}
          top={topOf("unplaced")}
          onTurn={(to) => onTurn({ ...turns, unplaced: to })}
        />
        <div className={styles.both}>
          <span aria-hidden="true">Both</span>
          {STEPS.map(({ by, way, sign }) => (
            <button
              key={way}
              type="button"
              aria-label={`Turn both 15° ${way}`}
              title={`Turn both 15° ${way}`}
              onClick={() => {
                const to = turnBoth(turns, by);
                onTurn(to);
                count("wheel.both");
                setTurned(to);
                setBrought(null);
              }}
            >
              <span aria-hidden="true">{sign}</span>
            </button>
          ))}
          <button
            type="button"
            aria-label={chosen && `Scene to the top: ${chosen.title}`}
            title={chosen ? undefined : "Select a scene first"}
            disabled={!chosen}
            onClick={() => {
              if (!chosen) return;
              onTurn({ ...turns, [chosen.part]: onCircle(-chosen.at) });
              setBrought(chosen.id);
              setTurned(null);
            }}
          >
            Scene to the top
          </button>
        </div>
        <button
          type="button"
          aria-label="Hide rotation controls"
          title="Hide rotation controls"
          className={styles.hide}
          // The keys, and some voices, press it without a place.
          onClick={({ detail }) => onHide(detail > 0)}
        >
          <span aria-hidden="true">×</span>
        </button>
        <output className={styles.said}>
          {atTop
            ? `${atTop.title} is at the top.`
            : isSame(turned, turns) &&
              `Story at ${shown(turns.story)}°, Unplaced at ${shown(turns.unplaced)}°.`}
        </output>
      </fieldset>
    </div>
  );
}

interface PartProps {
  readonly name: string;
  readonly turn: number;
  /** The title of the scene that is at the top of it. */
  readonly top: string | undefined;
  readonly onTurn: (to: number) => void;
}

function Part({ name, turn, top, onTurn }: PartProps) {
  const slider = useRef<HTMLInputElement>(null);
  const degrees = shown(turn);
  return (
    <>
      <label className={styles.rotate}>
        {name}
        <input
          ref={slider}
          type="range"
          aria-label={`Rotate ${name}`}
          min={0}
          max={359}
          value={degrees}
          aria-valuetext={`${degrees}°${top === undefined ? "" : `, ${top} at the top`}`}
          onChange={({ target }) => onTurn(target.valueAsNumber)}
        />
      </label>
      <button
        type="button"
        aria-label={`Reset ${name}`}
        disabled={turn === 0}
        onClick={() => {
          onTurn(0);
          // This button can't keep the focus.
          slider.current?.focus();
        }}
      >
        Reset
      </button>
    </>
  );
}
