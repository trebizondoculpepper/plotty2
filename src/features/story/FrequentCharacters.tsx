import { frequentCharacters } from "../../model/frequentCharacters.ts";
import { TagName } from "../../ui/TagName.tsx";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Numbers.module.css";

/** The ranks that show. */
const MOST = 5;

/** Who is in most scenes, each with a button that opens its tag. */
export function FrequentCharacters({ story, onOpenTag }: Pick<ViewProps, "story" | "onOpenTag">) {
  const characters = frequentCharacters(story, MOST);
  return (
    <section aria-label="Most frequent characters" className={styles.numbers}>
      <h3>Most frequent characters</h3>
      {characters.length === 0 ? (
        <p>No character is in a placed scene yet.</p>
      ) : (
        <ul className={styles.ranks}>
          {characters.map(({ tag, scenes, rank }) => (
            <li key={tag.id}>
              <span>{rank}.</span>
              <button
                type="button"
                title="Open this tag"
                data-tag-menu={tag.id}
                onClick={() => onOpenTag(tag.id)}
              >
                <TagName tag={tag} />
              </button>
              <span>{count(scenes, "scene")}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
