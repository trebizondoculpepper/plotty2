import type { PassageNote } from "../../model/passages.ts";
import styles from "./MarginNotes.module.css";

interface ToPassageProps {
  readonly note: PassageNote;
  readonly onPassage: () => void;
}

/** Says at the top of an open note what it is on, and leads there. */
export function ToPassage({ note, onPassage }: ToPassageProps) {
  const quoted = <span className={styles.quoted}>“{note.passage.words}”</span>;
  if (!note.place) return <p>{quoted} · passage gone</p>;
  return (
    <button type="button" className={styles.passage} title="Go to passage" onClick={onPassage}>
      <span className={styles.unseen}>Go to passage, note </span>
      <b>{note.place.number}</b> {quoted}
    </button>
  );
}
