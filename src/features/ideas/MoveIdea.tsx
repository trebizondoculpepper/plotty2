import { useId, useState } from "react";
import { SIDES } from "../../model/ideaBoard.ts";
import type { Idea } from "../../model/story.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import { PLACE_WORDS, type Place } from "../../ui/ideaNames.ts";
import styles from "../../ui/IdeaForm.module.css";

interface MoveIdeaProps {
  readonly idea: Idea;
  /** The other cards on the board. */
  readonly others: readonly Idea[];
  readonly names: ReadonlyMap<string, string>;
  readonly isGrid: boolean;
  readonly onMove: (place: Place, other: string) => void;
  readonly onClose: () => void;
}

/** Asks where a card should go. It does with two lists what dragging does. */
export function MoveIdea({ idea, others, names, isGrid, onMove, onClose }: MoveIdeaProps) {
  const form = useId();
  const places: readonly Place[] = isGrid ? ["before", "after"] : SIDES;
  const [place, setPlace] = useState(places[0]);
  const [other, setOther] = useState("");
  return (
    <Dialog
      title={`Move “${names.get(idea.id)}”`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Move
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          onMove(place, other);
        }}
      >
        <label>
          Place
          <select
            data-focus-first
            value={place}
            onChange={({ target }) =>
              setPlace(places.find((each) => each === target.value) ?? places[0])
            }
          >
            {places.map((each) => (
              <option key={each} value={each}>
                {PLACE_WORDS[each]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Idea
          <select required value={other} onChange={({ target }) => setOther(target.value)}>
            <option value="">Choose an idea…</option>
            {others.map(({ id }) => (
              <option key={id} value={id}>
                {names.get(id)}
              </option>
            ))}
          </select>
        </label>
      </form>
    </Dialog>
  );
}
