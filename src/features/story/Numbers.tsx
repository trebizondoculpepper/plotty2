import { statisticsOf } from "../../model/statistics.ts";
import type { Story } from "../../model/story.ts";
import { divisionOf } from "../../model/storyKind.ts";
import styles from "./Numbers.module.css";

/** How much of everything the story has. */
export function Numbers({ story }: { readonly story: Story }) {
  const now = statisticsOf(story);
  return (
    <section aria-label="In numbers" className={styles.numbers}>
      <h2>In numbers</h2>
      <List
        entries={[
          [divisionOf(story).Many, now.chapters],
          ["Placed scenes", now.placed],
          ["Unplaced scenes", now.unplaced],
          ["Words in the scenes", now.words],
          ["Used ideas", now.usedIdeas],
          ["Unused ideas", now.unusedIdeas],
          ["Tags", now.tags],
        ]}
      />
      <h3>Tags by type</h3>
      <List entries={now.tagTypes.map(({ type, tags }) => [type.name, tags])} />
    </section>
  );
}

function List({ entries }: { readonly entries: readonly (readonly [string, number])[] }) {
  return (
    <dl>
      {entries.map(([name, number]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{number.toLocaleString("en")}</dd>
        </div>
      ))}
    </dl>
  );
}
