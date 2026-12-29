import type { ReactNode } from "react";
import type { Color, Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { ideaPaint } from "../../ui/paint.ts";
import type { dropProps } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";

interface SetAsideProps {
  readonly name: string;
  readonly hint: string;
  readonly ideas: readonly Idea[];
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  /** What tells ideas with the same words apart. */
  readonly numbers: ReadonlyMap<string, string>;
  /** Also says whether it was the only one. */
  readonly onBack: (id: string, isOnly: boolean) => void;
  /** What makes it a place to drop cards on. */
  readonly drop?: ReturnType<typeof dropProps>;
  /** What else belongs to an idea. */
  readonly more?: (idea: Idea) => ReactNode;
}

/** Ideas that aren't on the board. */
export function SetAside(props: SetAsideProps) {
  const { name, hint, ideas, numbers, onlyColor, onBack, drop, more } = props;
  return (
    <section aria-label={name} className={styles.aside} {...drop}>
      <h2>{name}</h2>
      <p>{hint}</p>
      <ul>
        {ideas.map((idea, at) => (
          <li key={idea.id}>
            <button
              type="button"
              data-idea={idea.id}
              data-dimmed={onlyColor !== null && idea.color !== onlyColor}
              {...ideaPaint(idea)}
              onClick={({ currentTarget }) => {
                onBack(idea.id, !focusBeside(currentTarget.closest("ul"), at));
              }}
            >
              <span>{`${ideaWords(idea)}${numbers.get(idea.id)}`}</span>

              {idea.where === "used" && idea.outcome !== "" && <small>{idea.outcome}</small>}
            </button>
            {more?.(idea)}
          </li>
        ))}
      </ul>
    </section>
  );
}
