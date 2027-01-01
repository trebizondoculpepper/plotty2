import { useEffect, useRef } from "react";
import type { Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { quarters } from "../model/quarters.ts";
import { focusBeside } from "./focusBeside.ts";
import { scenePaint } from "./paint.ts";
import { Said } from "./Said.tsx";
import { distinctTitles, scenePlaces } from "./sceneMoves.ts";
import styles from "./SelectedScenes.module.css";
import { useSaid } from "./useSaid.ts";
import { count } from "./words.ts";

interface SelectedScenesProps {
  readonly story: Story;
  /** The ids of the selected scenes, in the order in which they show. */
  readonly ids: readonly string[];
  /** Takes one out of the selection, and changes nothing else. */
  readonly onDeselect: (id: string) => void;
  /** It stays beside the page, so it takes no focus by itself, and what it is in says how many there are. */
  readonly isInPanel?: boolean;
}

/** The selected scenes one below the other, each of which can be taken out. */
export function SelectedScenes(props: SelectedScenesProps) {
  const { story, ids, onDeselect, isInPanel = false } = props;
  const list = useRef<HTMLUListElement>(null);
  const [said, setSaid] = useSaid();
  useEffect(() => {
    if (!isInPanel) list.current?.querySelector("button")?.focus();
  }, [isInPanel]);
  const scenes = ids.flatMap((id) => story.scenes.find((scene) => scene.id === id) ?? []);
  const names = distinctTitles(scenes, scenePlaces(story));
  const places = quarters(story);
  return (
    <>
      <ul ref={list} aria-label="Selected scenes" className={styles.list}>
        {scenes.map((scene, at) => (
          <li key={scene.id}>
            <span
              {...scenePaint(scene.color, places.get(scene.id))}
              aria-hidden="true"
              className={styles.dot}
            />
            <span className={styles.title}>{names.get(scene.id)}</span>
            <button
              type="button"
              aria-label={`Deselect ${names.get(scene.id)}`}
              onClick={() => {
                // Before this one is gone. Without another there is nothing to go to here.
                focusBeside(list.current, at);
                onDeselect(scene.id);
                setSaid(
                  `${sceneTitle(scene)} is not selected any more. ${count(ids.length - 1, "scene")} selected.`,
                );
              }}
            >
              Deselect
            </button>
          </li>
        ))}
      </ul>
      {!isInPanel && <Said>{said}</Said>}
    </>
  );
}
