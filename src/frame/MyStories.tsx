import { useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Autosave } from "../state/autosave.ts";
import type { Book } from "../state/shelf.ts";
import { coverOf } from "../theme/palettes.ts";
import { textOn } from "../theme/colors.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { useSaid } from "../ui/useSaid.ts";
import { wordsOfBooks, type BookWords } from "./bookWords.ts";
import styles from "./MyStories.module.css";
import { NameStory } from "./NameStory.tsx";
import { Trash } from "./Trash.tsx";
import type { TrashActions } from "./useTrash.ts";
import { Versions, type Restoring } from "./Versions.tsx";
import { Tip } from "../ui/Tip.tsx";
import { TouchWord } from "../ui/TouchWord.tsx";

interface MyStoriesProps {
  readonly autosave: Autosave;
  readonly onOpen: (book: Book) => void;
  /** These say what came of it, or give null when something else says it. */
  readonly onRename: (book: Book, title: string) => Promise<string | null>;
  readonly onDownload: (book: Book) => Promise<string | null>;
  readonly onRestore: (restoring: Restoring) => void;
  /** Gives whether a restoring that was begun could still be called off. */
  readonly onGiveUp: () => boolean;
  readonly trash: TrashActions;
  /** The story that was open is in Trash, and a new one begins when this closes. */
  readonly isLeft: boolean;
  readonly onClose: () => void;
}

type Shelf = Awaited<ReturnType<Autosave["shelf"]>>;

/** All stories in this browser as books on a shelf. */
export function MyStories(props: MyStoriesProps) {
  const { autosave, onOpen, onRename, onDownload, onRestore, onGiveUp, onClose } = props;
  const { trash, isLeft } = props;
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [inTrash, setInTrash] = useState(0);
  const [isInTrash, setIsInTrash] = useState(false);
  /** Those that "Undo" brings back from Trash. */
  const [moved, setMoved] = useState<readonly string[] | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<Book | null>(null);
  const [lookingAt, setLookingAt] = useState<Book | null>(null);
  const [said, setSaid] = useSaid();
  /** The open story can be on its way to Trash, and nothing may be changed in it until it is there. */
  const isMoving = useRef(false);
  const close = () => {
    if (!isMoving.current) onClose();
  };
  const list = useRef<HTMLUListElement>(null);
  const refresh = useCallback(async () => {
    const [next, { books }] = await Promise.all([autosave.shelf(), autosave.inTrash()]);
    flushSync(() => {
      setShelf(next);
      setInTrash(books.length);
    });
  }, [autosave]);
  useEffect(() => {
    void refresh();
  }, [refresh]);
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
  const say = (report: string) => {
    setMoved(null);
    setSaid(report);
  };

  async function move(some: readonly Book[], at: number | null) {
    if (isMoving.current) return;
    isMoving.current = true;
    const came = await trash.move(some).finally(() => {
      isMoving.current = false;
    });
    if (came.ids) {
      const dialog = list.current?.closest("dialog");
      if (at === null || !focusBeside(list.current, at)) {
        const title = dialog?.querySelector("h2");
        title?.setAttribute("tabindex", "-1");
        title?.focus();
      }
      setOpenMenu(null);
      await refresh();
    }
    setMoved(came.ids);
    setSaid(came.words);
  }

  async function undo(ids: readonly string[]) {
    const words = await trash.undo(ids);
    await refresh();
    list.current?.querySelector<HTMLElement>(`[data-book="${CSS.escape(ids[0])}"] button`)?.focus();
    say(words);
  }

  return (
    <Dialog
      title="My Stories"
      onClose={close}
      isWide
      buttons={
        <>
          {isLeft && (
            <button type="button" onClick={close}>
              New story
            </button>
          )}
          <button type="button" onClick={close}>
            Close
          </button>
        </>
      }
    >
      <p>
        The stories that are kept in this browser, on this device. Clearing the browser’s data
        removes them.
      </p>
      <div className={styles.report}>
        <output className={styles.said}>{said}</output>
        {moved && (
          <button type="button" aria-label={`Undo: ${said}`} onClick={() => void undo(moved)}>
            Undo
          </button>
        )}
      </div>
      {shelf && !shelf.isWhole && (
        <p role="alert">This browser doesn’t give all of its stories. Close this and try again.</p>
      )}
      {shelf?.isWhole && books.length === 0 && <p>There are none here.</p>}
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
              onDownload={() => void onDownload(book).then((came) => came && say(came))}
              onTrash={() => void move([book], i)}
            />
          ))}
        </ul>
      )}
      <div className={styles.trash}>
        {books.length > 1 && (
          <button type="button" onClick={() => void move(books, null)}>
            Move all {books.length.toLocaleString("en")} stories to Trash
          </button>
        )}
        <button type="button" aria-haspopup="dialog" onClick={() => setIsInTrash(true)}>
          Trash ({inTrash.toLocaleString("en")})
        </button>
      </div>
      {isInTrash && (
        <Trash
          autosave={autosave}
          actions={trash}
          onChange={() => void refresh()}
          onClose={() => {
            setIsInTrash(false);
            say("");
            void refresh();
          }}
        />
      )}
      {lookingAt && (
        <Versions
          {...{ autosave, onRestore, onGiveUp }}
          book={lookingAt}
          onClose={() => {
            setLookingAt(null);
            // One that was saved can have been deleted.
            void refresh();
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
              if (came) say(came);
              await refresh();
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
  readonly onTrash: () => void;
}

function BookOnShelf(props: BookOnShelfProps) {
  const { book, words, isFirst, isMenuOpen, onMenu } = props;
  const { onOpen, onRename, onDownload, onVersions, onTrash } = props;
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
        <Tip>
          <button
            ref={more}
            type="button"
            aria-label={`More for ${words.name}`}
            aria-expanded={isMenuOpen}
            className={styles.more}
            onClick={() => onMenu(!isMenuOpen)}
          >
            ⋮<TouchWord>More</TouchWord>
          </button>
        </Tip>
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
          <button type="button" aria-label={`Move to Trash: ${words.name}`} onClick={onTrash}>
            Move to Trash
          </button>
        </div>
      )}
    </li>
  );
}
