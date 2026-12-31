import { useRef, useState } from "react";
import { shownScenes } from "../../model/chapters.ts";
import type { SceneSize } from "../../model/sceneSizes.ts";
import { sceneTitle } from "../../model/titles.ts";
import { bookCircle } from "../../model/wheelPlaces.ts";
import type { ViewProps } from "../../view.ts";
import { drawn, into, middle, onCircle } from "./geometry.ts";
import { UNTURNED, type Turns } from "../../storage/screens.ts";
import { turnStoryTo } from "./turns.ts";
import { useIdle } from "./useIdle.ts";
import styles from "./Wheel.module.css";

interface TurningProps extends Pick<ViewProps, "story" | "chosenChapters" | "current"> {
  readonly size: SceneSize;
  readonly turns: Turns;
  readonly onTurn: (turns: Turns) => void;
}

/**
 * Turns the wheel of the whole story, which changes nothing in the story. The slider, and what is at
 * the top, go by the ring. What waits outside it turns by as much. Left alone, it lets the wheel behind
 * it through.
 */
export function Turning(props: TurningProps) {
  const { story, chosenChapters, current, size, turns, onTurn } = props;
  const turn = turns.story;
  const box = useRef<HTMLDivElement>(null);
  const isIdle = useIdle(box, turns);
  const slider = useRef<HTMLInputElement>(null);
  const [brought, setBrought] = useState<{ readonly title: string; readonly to: number } | null>(
    null,
  );
  const isShown = shownScenes(story, chosenChapters);
  const placed = bookCircle(story, size).scenes.flatMap(({ scene: id, ...arc }) => {
    const scene = story.scenes.find((one) => one.id === id);
    return scene && isShown(scene) ? [{ id, title: sceneTitle(scene), arc }] : [];
  });
  const degrees = Math.round(turn) % 360;
  const top = placed.find(({ arc }) => into(arc, -turn) < arc.width);
  const chosen = placed.find(({ id }) => id === current);
  return (
    <div ref={box} data-corner data-idle={isIdle} className={styles.corner}>
      <fieldset aria-label="Turning">
        <label className={styles.rotate}>
          Rotate
          <input
            ref={slider}
            type="range"
            min={0}
            max={359}
            value={degrees}
            aria-valuetext={`${degrees}°${top ? `, ${top.title} at the top` : ""}`}
            onChange={({ target }) => onTurn(turnStoryTo(turns, target.valueAsNumber))}
          />
        </label>
        <button
          type="button"
          disabled={turn === 0 && turns.unplaced === 0}
          onClick={() => {
            onTurn(UNTURNED);
            // This button can't keep the focus.
            slider.current?.focus();
          }}
        >
          Reset
        </button>
        <button
          type="button"
          aria-label={chosen && `Scene to the top: ${chosen.title}`}
          title={chosen ? undefined : "Select a scene of the ring first"}
          disabled={!chosen}
          onClick={() => {
            if (!chosen) return;
            const to = onCircle(-middle(drawn(chosen.arc)));
            onTurn(turnStoryTo(turns, to));
            setBrought({ title: chosen.title, to });
          }}
        >
          Scene to the top
        </button>
        <output className={styles.said}>
          {brought?.to === turn && `${brought.title} is at the top.`}
        </output>
      </fieldset>
    </div>
  );
}
