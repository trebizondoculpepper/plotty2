import type { Ref } from "react";
import type { Idea } from "../../model/story.ts";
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
        {ideas.map(({ id, text, type, where, outcome }) => (
          <li key={id}>
            <button type="button" data-idea-type={type} onClick={() => onBack(id)}>
              <span>{text}</span>
              {where === "used" && outcome !== "" && <small>{outcome}</small>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
