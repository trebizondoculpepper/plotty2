import { useId, useState } from "react";
import { storyOrder, type SceneSpot } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { divisionOf } from "../model/storyKind.ts";
import { ChapterSelect } from "./ChapterSelect.tsx";
import { Dialog } from "./Dialog.tsx";
import styles from "./MoveScenes.module.css";
import { count } from "./words.ts";

interface MoveScenesProps {
  readonly story: Story;
  /** What moves, by its ids. */
  readonly ids: readonly string[];
  readonly onMove: (spot: SceneSpot) => void;
  readonly onClose: () => void;
}

const START = "";

/** Asks where scenes should go. It does with two lists what dragging does. */
export function MoveScenes({ story, ids, onMove, onClose }: MoveScenesProps) {
  const form = useId();
  const [angle, setAngle] = useState("");
  const order = storyOrder(story);
  const scenes = order.filter(({ id }) => ids.includes(id));
  const [chapter, setChapter] = useState(scenes[0]?.chapter ?? null);
  const othersIn = (id: string | null) =>
    order.filter((scene) => scene.chapter === id && !ids.includes(scene.id));
  const others = othersIn(chapter);
  // It begins with where the first of them is.
  const [after, setAfter] = useState(() => {
    const own = order.filter((scene) => scene.chapter === chapter);
    const place = own.findIndex(({ id }) => id === scenes[0]?.id);
    return own.slice(0, Math.max(0, place)).at(-1)?.id ?? START;
  });
  const what = scenes.length === 1 ? `“${sceneTitle(scenes[0])}”` : count(scenes.length, "scene");

  function spot(): SceneSpot {
    if (chapter === null && angle !== "") return { at: Number(angle) };
    if (after !== START) return { after };
    return others.length > 0 ? { before: others[0].id } : { endOf: chapter };
  }

  return (
    <Dialog
      title={`Move ${what}`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Move
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          onMove(spot());
        }}
      >
        <label>
          {divisionOf(story).One}
          <ChapterSelect
            story={story}
            value={chapter}
            onChange={(next) => {
              setAngle("");
              setChapter(next);
              setAfter(othersIn(next).at(-1)?.id ?? START);
            }}
          />
        </label>
        <label>
          Position
          <select
            disabled={angle !== ""}
            value={after}
            onChange={({ target }) => setAfter(target.value)}
          >
            <option value={START}>{others.length === 0 ? "The only one" : "At the start"}</option>
            {others.map((scene, i) => (
              <option key={scene.id} value={scene.id}>
                {i === others.length - 1 ? "At the end, after" : "After"} {i + 1}.{" "}
                {sceneTitle(scene)}
              </option>
            ))}
          </select>
        </label>
        {chapter === null && (
          <label>
            Track angle in degrees clockwise from the start
            <input
              type="number"
              min={0}
              max={359.99}
              step={0.01}
              value={angle}
              placeholder="Leave blank to use Position"
              onChange={(event) => setAngle(event.target.value)}
            />
          </label>
        )}
      </form>
    </Dialog>
  );
}
