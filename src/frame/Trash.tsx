import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { storyTitle } from "../model/titles.ts";
import type { Autosave } from "../state/autosave.ts";
import type { TrashedBook } from "../state/shelf.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { useSaid } from "../ui/useSaid.ts";
import { whenWords } from "../ui/words.ts";
import { stories, type TrashActions } from "./useTrash.ts";
import styles from "./Versions.module.css";

interface TrashProps {
  readonly autosave: Autosave;
  readonly actions: TrashActions;
  /** Called also when this was closed before the browser was done. */
  readonly onChange: () => void;
  readonly onClose: () => void;
}

/** The stories in Trash, to restore or to delete for good. */
export function Trash({ autosave, actions, onChange, onClose }: TrashProps) {
  const [found, setFound] = useState<Awaited<ReturnType<Autosave["inTrash"]>> | null>(null);
  const [asked, setAsked] = useState<readonly TrashedBook[] | null>(null);
  const [said, setSaid] = useSaid();
  const list = useRef<HTMLUListElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    void autosave.inTrash().then(setFound);
  }, [autosave]);
  const isThere = found !== null;
  useLayoutEffect(() => {
    // Until they were there, the focus had to be on a button. Later than now it would take away what
    // was begun on another one.
    if (isThere) list.current?.querySelector("button")?.focus();
  }, [isThere]);
  const books = found?.books ?? [];
  const names = books.map((book, i) => {
    const name = `${storyTitle(book)}, moved ${whenWords(book.at)}`;
    const same = books.filter((other) => storyTitle(other) === storyTitle(book));
    return same.length > 1 ? `${name}, no. ${same.indexOf(books[i]) + 1}` : name;
  });

  async function restore(book: TrashedBook, at: number) {
    const words = await actions.restore(book);
    onChange();
    const next = await autosave.inTrash();
    const isGone = !next.books.some(({ id }) => id === book.id);
    if (isGone && !focusBeside(list.current, at)) close.current?.focus();
    setFound(next);
    setSaid(words);
  }

  async function empty(all: readonly TrashedBook[]) {
    const isDone = await actions.empty(all);
    onChange();
    // That gives the focus back to "Empty Trash", which is about to go.
    flushSync(() => setAsked(null));
    close.current?.focus();
    setFound(await autosave.inTrash());
    setSaid(
      isDone
        ? `Deleted ${stories(all.length)} for good.`
        : "The browser refuses to delete all of it. What is left is still in Trash. Try again.",
    );
  }

  return (
    <Dialog
      title="Trash"
      onClose={onClose}
      buttons={
        <>
          {books.length > 0 && (
            <button type="button" aria-haspopup="dialog" onClick={() => setAsked(books)}>
              Empty Trash
            </button>
          )}
          <button ref={close} type="button" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <p>
        Stories stay here, with their versions, until you empty Trash. Clearing the browser’s data
        removes them, and those in My Stories too.
      </p>
      <output className={styles.said}>{said}</output>
      {found && !found.isWhole && (
        <p role="alert">This browser doesn’t give all of them. Close this and try again.</p>
      )}
      {found?.isWhole && books.length === 0 && <p>Trash is empty.</p>}
      {books.length > 0 && (
        <ul ref={list} aria-label="Stories in Trash" className={styles.list}>
          {books.map((book, i) => (
            <li key={book.id}>
              <span>{names[i]}</span>
              <button
                type="button"
                aria-label={`Restore ${names[i]}`}
                onClick={() => void restore(book, i)}
              >
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
      {asked && (
        <EmptyTrash
          books={asked}
          onEmpty={() => void empty(asked)}
          onClose={() => setAsked(null)}
        />
      )}
    </Dialog>
  );
}

interface EmptyTrashProps {
  readonly books: readonly TrashedBook[];
  readonly onEmpty: () => void;
  readonly onClose: () => void;
}

function EmptyTrash({ books, onEmpty, onClose }: EmptyTrashProps) {
  const many = stories(books.length);
  return (
    <Dialog
      title={`Delete ${many} for good?`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" data-focus-first onClick={onClose}>
            Cancel
          </button>
          <button type="button" onClick={onEmpty}>
            Delete {many} for good
          </button>
        </>
      }
    >
      <ul>
        {books.map((book) => (
          <li key={book.id}>{storyTitle(book)}</li>
        ))}
      </ul>
      <p>
        Every version of them in this browser goes too. This can’t be undone. Files that you
        downloaded stay.
      </p>
    </Dialog>
  );
}
