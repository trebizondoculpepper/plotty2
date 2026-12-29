import type { ReactNode } from "react";
import type { Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import styles from "./Ideas.module.css";
import { IdeaTypes } from "./IdeaTypes.tsx";

interface IdeaDetailsProps {
  /** In the order in which they were selected. */
  readonly selected: readonly Idea[];
  /** The title of the scene that the idea is a note on, for one that is. */
  readonly source: string | null;
  readonly onSource: () => void;
  /** Its links to other ideas. */
  readonly links: ReactNode;
  /** Makes a link between the two that are selected, unless they have one. */
  readonly onLink: (() => void) | null;
  /** Links to what the idea became. */
  readonly became: ReactNode;
  /** What to draw with, and on. */
  readonly sketch: ReactNode;
  readonly onEdit: (id: string, words: Partial<Pick<Idea, "text" | "type">>) => void;
  readonly onColor: () => void;
  readonly onPark: () => void;
  readonly onMerge: () => void;
  readonly onDelete: (id: string) => void;
}

/** What can be done with the selected cards. */
export function IdeaDetails(props: IdeaDetailsProps) {
  const { selected, source, onSource, links, onLink, became, sketch } = props;
  const { onEdit, onColor, onPark, onMerge, onDelete } = props;
  const [idea] = selected;
  return (
    <section aria-label="Selected ideas" className={styles.details}>
      {!idea && <p>Tap a card to write or sketch on it.</p>}
      {selected.length === 1 && (
        <>
          <IdeaTypes label="Type" type={idea.type} onChange={(type) => onEdit(idea.id, { type })} />
          <div className={styles.row}>
            <button type="button" onClick={onColor}>
              Colour
            </button>
            <button type="button" onClick={onPark}>
              Park
            </button>
            <ConfirmButton
              key={idea.id}
              label="Delete"
              question="Sure?"
              onConfirm={() => onDelete(idea.id)}
            />
          </div>
          <DraftField
            key={idea.id}
            label="Words"
            lines={5}
            value={idea.text}
            onSave={(text) => {
              // A note on a passage shows the passage instead.
              if (text.trim() === "" && !idea.about) return "An idea needs words.";
              onEdit(idea.id, { text });
              return null;
            }}
          />
          {idea.about && (
            <div className={styles.source}>
              <p>“{idea.about.passage}”</p>
              <button type="button" title="Show it in Edit scene" onClick={onSource}>
                ¶ {source}
              </button>
            </div>
          )}
          {links}
          {became}
          {sketch}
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
            <button type="button" onClick={onColor}>
              Colour
            </button>
            <button type="button" onClick={onPark}>
              Park {selected.length} cards
            </button>
          </div>
        </>
      )}
    </section>
  );
}
