import { useEffect, useId, useRef, useState } from "react";
import type { Autosave } from "../state/autosave.ts";
import type { Book } from "../state/shelf.ts";
import { coverOf } from "../theme/palettes.ts";
import { textOn } from "../theme/colors.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { useSaid } from "../ui/useSaid.ts";
import { wordsOfBooks, type BookWords } from "./bookWords.ts";
import styles from "./MyStories.module.css";
import { NameStory } from "./NameStory.tsx";
import { Versions, type Restoring } from "./Versions.tsx";

interface MyStoriesProps {
  readonly autosave: Autosave;
  readonly onOpen: (book: Book) => void;
  /** These say what came of it, or give null when something else says it. */
  readonly onRename: (book: Book, title: string) => Promise<string | null>;
  readonly onDownload: (book: Book) => Promise<string | null>;
  readonly onRestore: (restoring: Restoring) => void;
  /** Gives whether a restoring that was begun could still be called off. */
  readonly onGiveUp: () => boolean;
  readonly onClose: () => void;
}

type Shelf = Awaited<ReturnType<Autosave["shelf"]>>;

/** All stories in this browser as books on a shelf. */
export function MyStories(props: MyStoriesProps) {
  const { autosave, onOpen, onRename, onDownload, onRestore, onGiveUp, onClose } = props;
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<Book | null>(null);
  const [lookingAt, setLookingAt] = useState<Book | null>(null);
  const [said, setSaid] = useSaid();
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    void autosave.shelf().then(setShelf);
  }, [autosave]);
  const isThere = shelf !== null;
  useEffect(() => {
    // Until the books were there, the focus had to be on a button.
    if (isThere) list.current?.querySelector<HTMLElement>("[data-first]")?.focus();
  }, [isThere]);
  const books = shelf?.books ?? [];
  const words = wordsOfBooks(books);
  const first = Math.max(
    0,
    books.findIndex(({ isOpen }) => isOpen),
  );
  return (
    <Dialog
      title="My Stories"
      onClose={onClose}
      isWide
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <p>
        The stories that are kept in this browser, on this device. Clearing the browser’s data
        removes them.
      </p>
      <output className={styles.said}>{said}</output>
      {shelf && !shelf.isWhole && (
        <p role="alert">This browser doesn’t give all of its stories. Close this and try again.</p>
      )}
      {shelf?.isWhole && books.length === 0 && <p>There are none yet.</p>}
      {books.length > 0 && (
        <ul ref={list} aria-label="Stories" className={styles.shelf}>
          {books.map((book, i) => (
            <BookOnShelf
              key={book.id}
              book={book}
              words={words[i]}
              isFirst={i === first}
              isMenuOpen={openMenu === book.id}
              onMenu={(isOpen) => setOpenMenu(isOpen ? book.id : null)}
              onOpen={() => onOpen(book)}
              onRename={() => setRenaming(book)}
              onVersions={() => setLookingAt(book)}
              onDownload={() => void onDownload(book).then((came) => came && setSaid(came))}
            />
          ))}
        </ul>
      )}
      {lookingAt && (
        <Versions
          {...{ autosave, onRestore, onGiveUp }}
          book={lookingAt}
          onClose={() => {
            setLookingAt(null);
            // One that was saved can have been deleted.
            void autosave.shelf().then(setShelf);
          }}
        />
      )}
      {renaming && (
        <NameStory
          title="Rename story"
          initial={renaming.title}
          action="Rename"
          onClose={() => setRenaming(null)}
          onName={(title) => {
            setRenaming(null);
            void onRename(renaming, title).then(async (came) => {
              if (came) setSaid(came);
              setShelf(await autosave.shelf());
            });
          }}
        />
      )}
    </Dialog>
  );
}

interface BookOnShelfProps {
  readonly book: Book;
  readonly words: BookWords;
  readonly isFirst: boolean;
  readonly isMenuOpen: boolean;
  readonly onMenu: (isOpen: boolean) => void;
  readonly onOpen: () => void;
  readonly onRename: () => void;
  readonly onDownload: () => void;
  readonly onVersions: () => void;
}

function BookOnShelf(props: BookOnShelfProps) {
  const { book, words, isFirst, isMenuOpen, onMenu } = props;
  const { onOpen, onRename, onDownload, onVersions } = props;
  const id = useId();
  const more = useRef<HTMLButtonElement>(null);
  const color = coverOf(book.id);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the buttons in it take the keys
    <li
      data-book={book.id}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !isMenuOpen) return;
        // Only the menu closes, and not My Stories.
        event.preventDefault();
        more.current?.focus();
        onMenu(false);
      }}
    >
      <button
        type="button"
        data-cover
        data-first={isFirst || undefined}
        aria-label={words.name}
        aria-describedby={id}
        className={styles.cover}
        style={{ background: color, color: textOn(color) }}
        onClick={onOpen}
      >
        <span>{words.title}</span>
      </button>
      <div className={styles.about}>
        <p>
          {words.changed}
          <br />
          <span id={id}>
            {words.status}
            {book.isOpen && (
              <>
                <br />
                <strong>Open now</strong>
              </>
            )}
          </span>
        </p>
        <button
          ref={more}
          type="button"
          aria-label={`More for ${words.name}`}
          title={`More for ${words.title}`}
          aria-expanded={isMenuOpen}
          className={styles.more}
          onClick={() => onMenu(!isMenuOpen)}
        >
          ⋮
        </button>
      </div>
      {isMenuOpen && (
        <div className={styles.menu}>
          <button type="button" aria-label={`Rename ${words.name}`} onClick={onRename}>
            Rename
          </button>
          <button type="button" aria-label={`Download story ${words.name}`} onClick={onDownload}>
            Download story
          </button>
          <button type="button" aria-label={`Versions of ${words.name}`} onClick={onVersions}>
            Versions
          </button>
        </div>
      )}
    </li>
  );
}
