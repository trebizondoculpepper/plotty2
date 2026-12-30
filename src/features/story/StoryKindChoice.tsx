import { useId } from "react";
import { chooseKind, type StoryKind } from "../../model/storyKind.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./StoryPage.module.css";

const KINDS: readonly { readonly id: StoryKind; readonly name: string }[] = [
  { id: "novel", name: "Novel, with chapters and scenes" },
  { id: "play", name: "Play, with acts and scenes" },
];

/** Whether the story is a novel or a play, which is saved in it. */
export function StoryKindChoice({ story, change }: Pick<ViewProps, "story" | "change">) {
  const about = useId();
  return (
    <fieldset className={styles.choice} aria-describedby={about}>
      <legend>Kind of story</legend>
      {KINDS.map(({ id, name }) => (
        <label key={id}>
          <input
            type="radio"
            name="kind"
            checked={id === story.kind}
            onChange={() => change((now) => chooseKind(now, id))}
          />
          {name}
        </label>
      ))}
      <p id={about}>
        It decides the words of the app. Your scenes, their order and your own titles stay as they
        are.
      </p>
    </fieldset>
  );
}
