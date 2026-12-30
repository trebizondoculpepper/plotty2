import { Fragment, useId } from "react";
import { GUIDES } from "../../guides.ts";
import type { Guide, Stage } from "../../guides/guide.ts";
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
          {partsOf(guide).map(({ part, first, stages }) => (
            <Fragment key={first}>
              {part && <h3 className={styles.stagePart}>{part}</h3>}
              <ol
                aria-label={`${part ? `${part}: stages` : "Stages"} of ${guide.name}`}
                start={first + 1}
                className={styles.stages}
              >
                {stages.map(({ name, hint }) => (
                  <li key={name}>
                    <b>{name}.</b> {hint}
                  </li>
                ))}
              </ol>
            </Fragment>
          ))}
        </>
      )}
    </section>
  );
}

interface Part {
  readonly part: string | undefined;
  /** The place of its first stage, from 0. */
  readonly first: number;
  readonly stages: readonly Stage[];
}

/** The stages by the part they belong to. A guide without parts is one part without a name. */
function partsOf({ stages }: Guide): readonly Part[] {
  const starts = stages.flatMap(({ part }, i) =>
    i === 0 || part !== stages[i - 1].part ? [i] : [],
  );
  return starts.map((first, i) => ({
    part: stages[first].part,
    first,
    stages: stages.slice(first, starts[i + 1]),
  }));
}
