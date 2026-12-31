import type { Color, Idea } from "../../model/story.ts";
import { wordsWithPassage } from "../../model/ideas.ts";
import { colorWords } from "../../theme/palettes.ts";
import { SHEET } from "../../model/drawing.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { ideaPaint } from "../../ui/paint.ts";
import { Drawing } from "../../ui/Drawing.tsx";
import type { dropProps } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";
import { TYPE_WORDS } from "../../ui/ideaTypes.ts";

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
            <p>{wordsWithPassage(idea)}</p>
            {idea.drawing !== "" && (
              <svg
                viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
                role="img"
                aria-label={`Sketch of ${names.get(idea.id)}`}
              >
                <Drawing drawing={idea.drawing} isSmall />
              </svg>
            )}
            <small>
              {TYPE_WORDS.find(([type]) => type === idea.type)?.[1]}
              {idea.reason !== "" && ` · ${idea.reason}`}
            </small>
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
