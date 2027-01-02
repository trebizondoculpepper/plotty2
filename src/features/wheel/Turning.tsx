import { takeOver } from "./useReset.ts";
import { useRef, useState } from "react";
import { shownScenes } from "../../model/chapters.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { sceneTitle } from "../../model/titles.ts";
import { bookCircle, outerRing } from "../../model/wheelPlaces.ts";
import type { ViewProps } from "../../view.ts";
import { drawn, into, middle, onCircle, type Arc } from "./geometry.ts";
import type { Turns } from "../../storage/screens.ts";
import { useIdle } from "./useIdle.ts";
import styles from "./Wheel.module.css";
import { Tip } from "../../ui/Tip.tsx";

interface TurningProps extends Pick<ViewProps, "story" | "chosenChapters" | "current"> {
  readonly size: SceneSize;
  readonly turns: Turns;
  readonly isHidden: boolean;
  /** Whether the wheel shows what is unplaced. Otherwise only the story turns. */
  readonly hasUnplaced: boolean;
  readonly onHide: (withPointer: boolean) => void;
  readonly display: Turns;
  readonly onReset: () => void;
  readonly onTurn: (turns: Turns) => void;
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

/**
 * Turns the two parts of the wheel of the whole story, each on its own, which changes nothing in the
 * story. Left alone, it lets the wheel behind it through.
 */
export function Turning(props: TurningProps) {
  const { story, chosenChapters, current, size, turns, onTurn, hasUnplaced } = props;
  const box = useRef<HTMLDivElement>(null);
  const home = !turns.story && !(hasUnplaced && turns.unplaced);
  const isIdle = useIdle(box, turns);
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
    ...(hasUnplaced ? outerRing(story).scenes : []).flatMap(({ scene, ...arc }) =>
      placeOf("unplaced", scene, arc, middle(arc)),
    ),
  ];
  const topOf = (part: keyof Turns) =>
    places.find((one) => one.part === part && into(one.arc, -turns[part]) < one.arc.width)?.title;
  const chosen = places.find(({ id }) => id === current);
  // The scene can have moved since, also to the other part.
  const atTop = places.find(({ id, part, at }) => id === brought && turns[part] === onCircle(-at));
  return (
    <div
      ref={box}
      data-corner
      data-hidden={props.isHidden}
      data-idle={isIdle}
      className={styles.corner}
    >
      <fieldset aria-label="Turning">
        <Part
          name="Story"
          turn={turns.story}
          moving={props.display === turns ? undefined : props.display.story}
          top={topOf("story")}
          onTurn={(to) => onTurn({ ...props.display, story: to })}
        />
        {hasUnplaced && (
          <Part
            name="Unplaced"
            turn={turns.unplaced}
            moving={props.display === turns ? undefined : props.display.unplaced}
            top={topOf("unplaced")}
            onTurn={(to) => onTurn({ ...props.display, unplaced: to })}
          />
        )}
        <button
          type="button"
          className={styles.reset}
          disabled={home}
          onClick={() => {
            setBrought(null);
            props.onReset();
            box.current?.querySelector("input")?.focus();
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className={styles.action}
          aria-label={chosen && `Scene to the top: ${chosen.title}`}
          title={chosen ? undefined : "Select a scene first"}
          disabled={!chosen}
          onClick={() => {
            if (!chosen) return;
            onTurn({ ...props.display, [chosen.part]: onCircle(-chosen.at) });
            setBrought(chosen.id);
          }}
        >
          Scene to the top
        </button>
        <Tip>
          <button
            type="button"
            aria-label="Hide rotation controls"
            className={styles.hide}
            onClick={({ detail }) => props.onHide(detail > 0)}
          >
            <span aria-hidden="true">×</span>
          </button>
        </Tip>
        <output className={styles.said}>{atTop && `${atTop.title} is at the top.`}</output>
      </fieldset>
    </div>
  );
}

interface PartProps {
  readonly name: string;
  readonly turn: number;
  readonly moving: number | undefined;
  /** The title of the scene that is at the top of it. */
  readonly top: string | undefined;
  readonly onTurn: (to: number) => void;
}

function Part({ name, moving, turn, top, onTurn }: PartProps) {
  const degrees = Math.round(turn) % 360;
  return (
    <label className={styles.rotate}>
      {name}
      <input
        type="range"
        aria-label={`Rotate ${name}`}
        min={0}
        max={359}
        value={degrees}
        onKeyDown={moving === undefined ? undefined : takeOver(moving, onTurn)}
        aria-valuetext={`${degrees}°${top === undefined ? "" : `, ${top} at the top`}`}
        onChange={({ target }) => onTurn(target.valueAsNumber)}
      />
    </label>
  );
}
