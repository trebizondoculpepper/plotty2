import type { Idea } from "../../model/story.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import styles from "./Ideas.module.css";
import { IdeaTypes } from "./IdeaTypes.tsx";

interface IdeaDetailsProps {
  /** In the order in which they were selected. */
  readonly selected: readonly Idea[];
  readonly onEdit: (id: string, words: Partial<Pick<Idea, "text" | "type">>) => void;
  readonly onPark: () => void;
  readonly onMerge: () => void;
  readonly onDelete: (id: string) => void;
}

/** What can be done with the selected cards. */
export function IdeaDetails({ selected, onEdit, onPark, onMerge, onDelete }: IdeaDetailsProps) {
  const [idea] = selected;
  return (
    <section aria-label="Selected ideas" className={styles.details}>
      {!idea && <p>Tap a card to write on it.</p>}
      {selected.length === 1 && (
        <>
          <DraftField
            key={idea.id}
            label="Words"
            lines={5}
            value={idea.text}
            onSave={(text) => {
              if (text.trim() === "") return "An idea needs words.";
              onEdit(idea.id, { text });
              return null;
            }}
          />
          <IdeaTypes label="Type" type={idea.type} onChange={(type) => onEdit(idea.id, { type })} />
          <div className={styles.row}>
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
        </>
      )}
      {selected.length > 1 && (
        <>
          <ol>
            {selected.map(({ id, text }) => (
              <li key={id}>{text}</li>
            ))}
          </ol>
          <div className={styles.row}>
            <button type="button" onClick={onMerge}>
              Merge {selected.length} cards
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
