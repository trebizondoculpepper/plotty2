import type { Color, Idea } from "../../model/story.ts";
import { colorWords } from "../../theme/palettes.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { ResolvedIdea } from "../../ui/ResolvedIdea.tsx";
import { ideaPaint } from "../../ui/paint.ts";
import type { dropProps } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";

interface ResolvedProps {
  readonly ideas: readonly Idea[];
  readonly names: ReadonlyMap<string, string>;
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  /** What makes it a place to drop cards on. */
  readonly drop: ReturnType<typeof dropProps>;
  /** Also says whether it was the only one. */
  readonly onReopen: (id: string, isOnly: boolean) => void;
}

/** The ideas that are dealt with, to read and to bring back. */
export function Resolved({ ideas, names, onlyColor, drop, onReopen }: ResolvedProps) {
  return (
    <section aria-label="Resolved" className={styles.aside} {...drop}>
      <h2>Resolved</h2>
      <p>Drag cards here when you are done with them. They keep everything, also their links.</p>
      <ul className={styles.resolved}>
        {ideas.map((idea, at) => (
          <li
            key={idea.id}
            data-resolved={idea.id}
            tabIndex={-1}
            data-dimmed={onlyColor !== null && idea.color !== onlyColor}
            {...ideaPaint(idea)}
          >
            <ResolvedIdea idea={idea} name={names.get(idea.id) ?? ""} />
            <button
              type="button"
              aria-label={`Reopen ${names.get(idea.id)}`}
              title={colorWords(idea.color) || undefined}
              onClick={({ currentTarget }) => {
                onReopen(idea.id, !focusBeside(currentTarget.closest("ul"), at));
              }}
            >
              Reopen
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
