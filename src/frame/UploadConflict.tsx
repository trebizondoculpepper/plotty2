import { useId, useState } from "react";
import type { Book } from "../state/shelf.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { useSaid } from "../ui/useSaid.ts";
import { wordsOfBooks } from "./bookWords.ts";
import styles from "./UploadConflict.module.css";
import type { Conflict } from "./useUpload.ts";

interface UploadConflictProps extends Conflict {
  readonly onKeepBoth: () => void;
  readonly onReplace: (book: Book) => void;
  readonly onClose: () => void;
}

/** Asks what to do with a file whose title a story in My Stories has already. */
export function UploadConflict(props: UploadConflictProps) {
  const { title, numbered, books, isWhole, failure, onKeepBoth, onReplace, onClose } = props;
  const id = useId();
  const [isVersion, setIsVersion] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [said, setSaid] = useSaid();
  const canReplace = isWhole && books.length > 0;
  const words = wordsOfBooks(books);
  const about = ({ isOpen }: Book, i: number) =>
    `${words[i].name}, ${isOpen ? "open now" : words[i].status}`;
  // The only one needs no choice.
  const book = books.length === 1 ? books[0] : books.find((each) => each.id === chosen);

  function upload() {
    if (!isVersion || !canReplace) onKeepBoth();
    else if (book) onReplace(book);
    else setSaid("Choose first which story it belongs to.");
  }

  return (
    <Dialog
      title={
        books.length > 0
          ? `“${title}” is already in My Stories`
          : `“${title}” isn’t in My Stories any more`
      }
      onClose={onClose}
      holdsWork
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={upload}>
            Upload
          </button>
        </>
      }
    >
      {failure && (
        <p key={failure.number} role="alert">
          <strong>Nothing was replaced.</strong> {failure.why}
        </p>
      )}
      {books.length === 1 && <p>{about(books[0], 0)}.</p>}
      {books.length > 0 && <p>The same title doesn’t mean that it is the same story.</p>}
      <fieldset className={styles.choice}>
        <legend>What should happen with the file?</legend>
        <label>
          <input
            type="radio"
            name={id}
            data-focus-first
            checked={!isVersion || !canReplace}
            onChange={() => setIsVersion(false)}
          />
          <span>
            <strong>Keep both</strong>
            <br />
            The file is added as “{numbered}”. No other story changes.
          </span>
        </label>
        {canReplace && (
          <label>
            <input type="radio" name={id} checked={isVersion} onChange={() => setIsVersion(true)} />
            <span>
              <strong>Save as a new version</strong>
              <br />
              The file takes the place of the story in My Stories. Undo brings back what was there
              before.
            </span>
          </label>
        )}
      </fieldset>
      {!isWhole && (
        <p>It can’t be a new version of a story, since not all of the file can be read.</p>
      )}
      {canReplace && isVersion && books.length > 1 && (
        <fieldset className={styles.choice}>
          <legend>A new version of which story?</legend>
          {books.map((each, i) => (
            <label key={each.id}>
              <input
                type="radio"
                name={`${id}-story`}
                checked={each.id === chosen}
                onChange={() => {
                  setChosen(each.id);
                  setSaid("");
                }}
              />
              <span>{about(each, i)}</span>
            </label>
          ))}
        </fieldset>
      )}
      <output className={styles.said}>{said}</output>
    </Dialog>
  );
}
