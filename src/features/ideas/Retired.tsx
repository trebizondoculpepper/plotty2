import type { Color, Idea } from "../../model/story.ts";
import { colorWords } from "../../theme/palettes.ts";
import { SHEET } from "../../model/drawing.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { ideaPaint } from "../../ui/paint.ts";
import { Drawing } from "../../ui/Drawing.tsx";
import type { dropProps } from "./dropPlaces.ts";
import styles from "./Ideas.module.css";
import { TYPE_WORDS } from "../../ui/ideaTypes.ts";

interface RetiredProps {
  readonly ideas: readonly Idea[];
  readonly names: ReadonlyMap<string, string>;
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  /** What makes it a place to drop cards on. */
  readonly drop: ReturnType<typeof dropProps>;
  /** Also says whether it was the only one. */
  readonly onUnretire: (id: string, isOnly: boolean) => void;
}

/** The ideas that are no longer in use, to read and to bring back. */
export function Retired({ ideas, names, onlyColor, drop, onUnretire }: RetiredProps) {
  return (
    <section aria-label="Retired" className={styles.aside} {...drop}>
      <h2>Retired</h2>
      <p>Drag cards here to retire them. They keep what is on them, and lose their links.</p>
      <ul className={styles.retired}>
        {ideas.map((idea, at) => (
          <li
            key={idea.id}
            data-retired={idea.id}
            tabIndex={-1}
            data-dimmed={onlyColor !== null && idea.color !== onlyColor}
            {...ideaPaint(idea)}
          >
            <p>{idea.text}</p>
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
              aria-label={`Unretire ${names.get(idea.id)}`}
              title={colorWords(idea.color) || undefined}
              onClick={({ currentTarget }) => {
                onUnretire(idea.id, !focusBeside(currentTarget.closest("ul"), at));
              }}
            >
              Unretire
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
