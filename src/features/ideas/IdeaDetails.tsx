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
  /** Its links to scenes and tags. */
  readonly inStory: ReactNode;
  /** Shows what would be asked for a picture of it. */
  readonly illustrate: ReactNode;
  /** The pictures that it has. */
  readonly pictures: ReactNode;
  /** What to draw with, and on. */
  readonly sketch: ReactNode;
  readonly onEdit: (id: string, words: Partial<Pick<Idea, "text" | "type">>) => void;
  readonly onColor: () => void;
  readonly onRetire: () => void;
  readonly onPromote: (to: "scene" | "tag") => void;
  /** Asks for the scene that gets its words, if there is one. */
  readonly onAdd: (() => void) | null;
  /** Asks for its place among the others, if there are any. */
  readonly onMove: (() => void) | null;
  readonly onMerge: () => void;
  readonly onDelete: (id: string) => void;
}

/** What can be done with the selected cards. */
export function IdeaDetails(props: IdeaDetailsProps) {
  const { selected, source, onSource, links, onLink, inStory, illustrate, sketch } = props;
  const { pictures, onEdit, onColor, onRetire, onMerge, onDelete } = props;
  const { onPromote, onAdd, onMove } = props;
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
            <button type="button" onClick={onRetire}>
              Retire
            </button>
            <ConfirmButton
              key={idea.id}
              label="Delete"
              question="Sure?"
              asks="Delete this idea?"
              onConfirm={() => onDelete(idea.id)}
            />
          </div>
          <div className={styles.row}>
            {onMove && (
              <button type="button" onClick={onMove}>
                Move to…
              </button>
            )}
            <button type="button" onClick={() => onPromote("scene")}>
              Promote to scene
            </button>
            <button type="button" onClick={() => onPromote("tag")}>
              Promote to tag
            </button>
            {onAdd && (
              <button type="button" onClick={onAdd}>
                Add to scene…
              </button>
            )}
            {illustrate}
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
              <button type="button" title="Show it in the Scene Inspector" onClick={onSource}>
                ¶ {source}
              </button>
            </div>
          )}
          {links}
          {inStory}
          {pictures}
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
            <button type="button" onClick={onRetire}>
              Retire {selected.length} cards
            </button>
          </div>
        </>
      )}
    </section>
  );
}
