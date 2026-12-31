import { useId } from "react";
import { passagesOf } from "../model/passages.ts";
import type { Idea, Story } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { focusBeside } from "../ui/focusBeside.ts";
import { usePartName } from "../ui/partName.ts";
import styles from "./IdeaInspector.module.css";

interface IdeaPassagesProps {
  readonly story: Story;
  readonly idea: Idea;
  /** Opens a scene at one of them. */
  readonly onOpen: (scene: string, passage: string) => void;
  /** Gets the id of one, and what to call it. */
  readonly onUnlink: (passage: string, name: string) => void;
  /** Takes the focus when none is left. */
  readonly focusElsewhere: () => void;
}

/** The passages that an idea is a note on, in the order of the story. */
export function IdeaPassages(props: IdeaPassagesProps) {
  const { story, idea, onOpen, onUnlink, focusElsewhere } = props;
  const part = usePartName("Passages");
  const field = useId();
  if (idea.passages.length === 0) return null;
  return (
    <section aria-label={part} className={styles.passages}>
      <h3>Passages</h3>
      <ul>
        {passagesOf(story, idea).map(({ passage: { id, words }, place, scene }, at) => (
          <li key={id} className={styles.source}>
            <p id={`${field}-${id}`}>
              “{words}”{!place && " · Passage unavailable"}
            </p>
            <div className={styles.row}>
              <button
                type="button"
                title="Show it in the Scene Inspector"
                aria-describedby={`${field}-${id}`}
                onClick={() => onOpen(scene.id, id)}
              >
                ¶ {sceneTitle(scene)}
                {place && `, note ${place.number}`}
              </button>
              <button
                type="button"
                aria-label={`Unlink “${words}”`}
                onClick={({ currentTarget }) => {
                  if (!focusBeside(currentTarget.closest("ul"), at)) focusElsewhere();
                  onUnlink(id, `“${words}”`);
                }}
              >
                Unlink
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
