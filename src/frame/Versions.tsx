import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Story } from "../model/story.ts";
import { storyTitle } from "../model/titles.ts";
import type { Autosave } from "../state/autosave.ts";
import type { Book, Earlier } from "../state/shelf.ts";
import { readStory } from "../storage/readStory.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { Dialog } from "../ui/Dialog.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { useSaid } from "../ui/useSaid.ts";
import { VersionPreview, type Shown } from "./VersionPreview.tsx";
import styles from "./Versions.module.css";
import { wordsOfVersions } from "./versionWords.ts";

/** What the author wants back. */
export interface Restoring {
  /** The story as it is now, which that takes the place of. */
  readonly book: Book;
  readonly story: Story;
  /** Which state it is, in words. */
  readonly words: string;
  readonly onFailed: (why: string) => Promise<void>;
}

interface VersionsProps {
  readonly autosave: Autosave;
  readonly book: Book;
  readonly onRestore: (restoring: Restoring) => void;
  /** Gives whether a restoring that was begun could still be called off. */
  readonly onGiveUp: () => boolean;
  readonly onClose: () => void;
}

const NOT_DELETED = {
  last: "It wasn’t deleted. It is all that this browser has of the story.",
  refused: "It wasn’t deleted, because the browser refuses. Try again.",
} as const;

/** The earlier states of a story, to look at, to restore and to delete. */
export function Versions({ autosave, book, onRestore, onGiveUp, onClose }: VersionsProps) {
  const [found, setFound] = useState<Awaited<ReturnType<Autosave["earlier"]>> | null>(null);
  const [now, setNow] = useState(book);
  const [shown, setShown] = useState<Shown | null>(null);
  const [said, setSaid] = useSaid();
  const list = useRef<HTMLUListElement>(null);
  const failures = useRef(0);
  useEffect(() => {
    void autosave.earlier(book.id).then(setFound);
  }, [autosave, book.id]);
  const isThere = found !== null;
  useLayoutEffect(() => {
    // Until they were there, the focus had to be on a button. Later than now it would take away what
    // was begun on another one.
    if (isThere) list.current?.querySelector("button")?.focus();
  }, [isThere]);
  const all = found?.all ?? [];
  const words = wordsOfVersions(all);

  async function lookAt(version: Earlier, about: string) {
    const state = await autosave.earlierState(version);
    const read = state && readStory(state.file, state.images);
    if (!read?.ok) setSaid(`${about}: it can’t be read.`);
    else setShown({ story: read.story, isWhole: read.mistakes.length === 0, about, failure: null });
  }

  async function remove(version: Earlier, at: number) {
    const outcome = await autosave.deleteEarlier(book.id, version);
    if (outcome !== "deleted") {
      setSaid(NOT_DELETED[outcome]);
      return;
    }
    if (!focusBeside(list.current, at))
      list.current?.closest("dialog")?.querySelector<HTMLElement>("[data-close]")?.focus();
    setFound(await autosave.earlier(book.id));
    setSaid(`Deleted: ${words[at]}.`);
  }

  function restore({ story, about }: Shown) {
    onRestore({
      ...{ book: now, story, words: about },
      onFailed: async (why) => {
        // The next try is about the story as it is by then.
        const { books } = await autosave.shelf();
        setNow((before) => books.find(({ id }) => id === before.id) ?? before);
        failures.current += 1;
        setShown((was) => was && { ...was, failure: { why, number: failures.current } });
      },
    });
  }

  return (
    <Dialog
      title={`Versions of “${storyTitle(book)}”`}
      onClose={onClose}
      buttons={
        <button type="button" data-close onClick={onClose}>
          Close
        </button>
      }
    >
      <p>
        Earlier states of this story in this browser, the newest first. “Open story” always opens it
        as it is now.
      </p>
      <output className={styles.said}>{said}</output>
      {found && !found.isWhole && (
        <p role="alert">This browser doesn’t give all of them. Close this and try again.</p>
      )}
      {found?.isWhole && all.length === 0 && (
        <p>There are none yet. “Save story” keeps one, and so does autosave while you write.</p>
      )}
      {all.length > 0 && (
        <ul ref={list} aria-label="Versions" className={styles.list}>
          {all.map((version, i) => (
            <li key={version.key}>
              <span>{words[i]}</span>
              <button
                type="button"
                aria-label={`Look at: ${words[i]}`}
                onClick={() => void lookAt(version, words[i])}
              >
                Look at
              </button>
              {version.kind === "saved" && (
                <ConfirmButton
                  label="Delete"
                  name={`Delete: ${words[i]}`}
                  question="Delete for good?"
                  asks={`Delete for good: ${words[i]}?`}
                  onConfirm={() => void remove(version, i)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {shown && (
        <VersionPreview
          {...shown}
          onRestore={() => restore(shown)}
          onClose={() => onGiveUp() && setShown(null)}
        />
      )}
    </Dialog>
  );
}
