import type { Ref } from "react";
import type { Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { PartColor } from "../../ui/PartColor.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./Ideas.module.css";

interface SelectedIdeasProps extends Pick<ViewProps, "story" | "change"> {
  readonly ref: Ref<HTMLElement>;
  /** Its height while a card is dragged, whatever is selected then. */
  readonly height: number | undefined;
  /** In the order in which they were selected. */
  readonly selected: readonly Idea[];
  /** How many ideas the filter hides since the last change. */
  readonly hidden: number;
  /** What the filter hides of the links of the one that is selected, in words. */
  readonly hiddenLinks: readonly string[];
  /** Makes a link between the two that are selected, unless they have one. */
  readonly onLink: (() => void) | null;
  readonly onInspect: (id: string) => void;
  /** Asks for its place among the others, if there are any. */
  readonly onMove: (() => void) | null;
  readonly onResolve: () => void;
  readonly onMerge: () => void;
}

/** What can be done on the board with the selected cards. The Idea Inspector has the rest. */
export function SelectedIdeas(props: SelectedIdeasProps) {
  const { ref, height, selected, hidden, hiddenLinks, onLink, onInspect, onMove } = props;
  const { story, change, onResolve, onMerge } = props;
  const [idea] = selected;
  return (
    <section
      ref={ref}
      aria-label="Selected ideas"
      className={styles.details}
      style={height === undefined ? undefined : { height, overflow: "hidden" }}
    >
      <output>{hidden > 0 && `The filter hides ${hidden === 1 ? "it" : "them"} now.`}</output>
      {!idea && hidden === 0 && (
        <p>Click or tap a card to select it. A double click opens it, to write or sketch on it.</p>
      )}
      {selected.length === 1 && (
        <>
          <div className={styles.row}>
            <button type="button" onClick={() => onInspect(idea.id)}>
              Idea Inspector
            </button>
            {onMove && (
              <button type="button" onClick={onMove}>
                Move to…
              </button>
            )}
          </div>
          {hiddenLinks.map((words) => (
            <p key={words}>{words}</p>
          ))}
        </>
      )}
      {selected.length > 1 && (
        <>
          <ol>
            {selected.map((each) => (
              <li key={each.id}>{ideaWords(each)}</li>
            ))}
          </ol>
          <div className={styles.row}>
            {onLink && (
              <button type="button" onClick={onLink}>
                Link 2 cards
              </button>
            )}
            <button type="button" onClick={onMerge}>
              Merge {selected.length} cards
            </button>
            <PartColor {...{ story, change }} part="ideas" ids={selected.map(({ id }) => id)}>
              Colour
            </PartColor>
            <button type="button" onClick={onResolve}>
              Resolve {selected.length} cards
            </button>
          </div>
        </>
      )}
    </section>
  );
}
