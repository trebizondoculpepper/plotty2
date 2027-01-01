import type { Story } from "../model/story.ts";
import { ideaWords, sceneTitle } from "../model/titles.ts";
import { quarters } from "../model/quarters.ts";
import { ideaPaint, scenePaint, type Paint } from "../ui/paint.ts";
import { PartColor } from "../ui/PartColor.tsx";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import styles from "./SelectedNames.module.css";

interface SelectedNamesProps extends Pick<ViewProps, "story" | "change"> {
  /** The ids of the scenes or ideas that are selected. */
  readonly ids: readonly string[];
  readonly hasIdeas: boolean;
}

/** Says what a command would change while more than one thing is selected. */
export function SelectedNames({ story, change, ids, hasIdeas }: SelectedNamesProps) {
  const things = count(ids.length, hasIdeas ? "idea" : "scene");
  return (
    <>
      <PartColor {...{ story, change, ids }} part={hasIdeas ? "ideas" : "scenes"}>
        Colour {things}
      </PartColor>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- so that the arrow keys can scroll it */}
      <section aria-label={`${things} selected`} tabIndex={0} className={styles.names}>
        <ul>
          {namesOf(story, ids, hasIdeas).map(({ id, name, paint }) => (
            <li key={id}>
              <span {...paint} data-square={hasIdeas} className={styles.dot} />
              {name}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

interface Named {
  readonly id: string;
  readonly name: string;
  readonly paint: Paint;
}

function namesOf(story: Story, ids: readonly string[], hasIdeas: boolean): readonly Named[] {
  if (hasIdeas) {
    // In the order in which they were made, since a board has no first and last.
    return story.ideas
      .filter(({ id }) => ids.includes(id))
      .map((idea) => ({ id: idea.id, name: ideaWords(idea), paint: ideaPaint(idea) }));
  }
  const places = quarters(story);
  const scenes = new Map(story.scenes.map((scene) => [scene.id, scene]));
  // In the order of the view.
  return ids.flatMap((id) => {
    const scene = scenes.get(id);
    if (!scene) return [];
    return { id, name: sceneTitle(scene), paint: scenePaint(scene.color, places.get(id)) };
  });
}
