import { useId } from "react";
import { GUIDES } from "../../guides.ts";
import { chooseGuide, GUIDE_IDS } from "../../model/guide.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./StoryPage.module.css";

/** Which guide the hub of the wheel shows, if any, and what it says. */
export function GuideChoice({ story, change }: Pick<ViewProps, "story" | "change">) {
  const field = useId();
  const about = useId();
  const guide = story.guide && GUIDES[story.guide];
  return (
    <section aria-label="Story structure guidance" className={styles.part}>
      <label htmlFor={field}>Story structure guidance</label>
      <select
        id={field}
        data-guidance
        aria-describedby={about}
        className={styles.guides}
        value={story.guide ?? ""}
        onChange={({ target }) => {
          const chosen = GUIDE_IDS.find((id) => id === target.value) ?? null;
          change((now) => chooseGuide(now, chosen));
        }}
      >
        <option value="">Off</option>
        {GUIDE_IDS.map((id) => (
          <option key={id} value={id}>
            {GUIDES[id].name}
          </option>
        ))}
      </select>
      <p id={about} className={styles.quiet}>
        It shows the stages of a story in the middle of the wheel, as a reminder. Your scenes and
        chapters stay as they are.
      </p>
      {guide && (
        <>
          <p>{guide.purpose}</p>
          <p>{guide.background}</p>
          <ol aria-label={`Stages of ${guide.name}`} className={styles.stages}>
            {guide.stages.map(({ name, hint }) => (
              <li key={name}>
                <b>{name}.</b> {hint}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
