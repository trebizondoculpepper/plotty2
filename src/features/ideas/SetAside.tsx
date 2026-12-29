import type { ReactNode } from "react";
import type { Color, Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { ideaPaint } from "../../ui/paint.ts";
import type { dropProps } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";

interface SetAsideProps {
  readonly name: string;
  readonly hint: string;
  readonly ideas: readonly Idea[];
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  readonly onBack: (id: string) => void;
  /** What makes it a place to drop cards on. */
  readonly drop?: ReturnType<typeof dropProps>;
  /** What else belongs to an idea. */
  readonly more?: (idea: Idea) => ReactNode;
}

/** Ideas that aren't on the board. */
export function SetAside({ name, hint, ideas, onlyColor, onBack, drop, more }: SetAsideProps) {
  return (
    <section aria-label={name} className={styles.aside} {...drop}>
      <h2>{name}</h2>
      <p>{hint}</p>
      <ul>
        {ideas.map((idea) => (
          <li key={idea.id}>
            <button
              type="button"
              data-idea={idea.id}
              data-dimmed={onlyColor !== null && idea.color !== onlyColor}
              {...ideaPaint(idea)}
              onClick={() => onBack(idea.id)}
            >
              <span>{ideaWords(idea)}</span>
              {idea.where === "used" && idea.outcome !== "" && <small>{idea.outcome}</small>}
            </button>
            {more?.(idea)}
          </li>
        ))}
      </ul>
    </section>
  );
}
