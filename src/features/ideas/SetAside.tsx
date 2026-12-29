import type { Ref } from "react";
import type { Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import styles from "./Ideas.module.css";

interface SetAsideProps {
  readonly name: string;
  readonly hint: string;
  readonly ideas: readonly Idea[];
  readonly onBack: (id: string) => void;
  /** Whether a card is held over it. */
  readonly isTarget?: boolean;
  readonly ref?: Ref<HTMLElement>;
}

/** Ideas that aren't on the board. */
export function SetAside({ name, hint, ideas, onBack, isTarget = false, ref }: SetAsideProps) {
  return (
    <section ref={ref} aria-label={name} className={styles.aside} data-target={isTarget}>
      <h2>{name}</h2>
      <p>{hint}</p>
      <ul>
        {ideas.map((idea) => (
          <li key={idea.id}>
            <button
              type="button"
              data-idea={idea.id}
              data-idea-type={idea.type}
              onClick={() => onBack(idea.id)}
            >
              <span>{ideaWords(idea)}</span>
              {idea.where === "used" && idea.outcome !== "" && <small>{idea.outcome}</small>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
