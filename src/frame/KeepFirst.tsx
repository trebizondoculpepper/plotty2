import { useState } from "react";
import { storyTitle } from "../model/titles.ts";
import type { AutosaveState } from "../state/autosave.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { useSaid } from "../ui/useSaid.ts";
import styles from "./KeepFirst.module.css";

interface KeepFirstProps {
  /** The story that is open. */
  readonly story: { readonly title: string };
  /** The title of the one that is to open. */
  readonly next: string;
  /** What isn't in the story yet, or is in another one. While there is any, only this is asked. */
  readonly unfinished: readonly string[];
  readonly saving: AutosaveState;
  /** By now opening the other one loses nothing. */
  readonly isSafe: boolean;
  /** Opens it in any case. */
  readonly onOpen: () => void;
  /** The author lets go of what isn't finished. */
  readonly onWithout: () => void;
  /** Tries to keep it, and opens the other one then. Gives whether that worked. */
  readonly onTryAgain: () => Promise<boolean>;
  readonly onSave: () => Promise<boolean>;
  /** Says what came of it, or gives null when it failed. */
  readonly onDownload: () => string | null;
  readonly onClose: () => void;
}

/** Asks before another story opens, when something of this one would be lost. */
export function KeepFirst(props: KeepFirstProps) {
  const { story, next, unfinished, saving, isSafe, onClose } = props;
  const { onOpen, onWithout, onTryAgain, onSave, onDownload } = props;
  const [said, setSaid] = useSaid();
  const [wasDownloaded, setWasDownloaded] = useState(false);
  const title = storyTitle(story);
  const cancel = (
    <button type="button" data-focus-first onClick={onClose}>
      Cancel
    </button>
  );
  if (unfinished.length > 0) {
    return (
      <Dialog
        key="unfinished"
        title="Something isn’t saved yet"
        onClose={onClose}
        holdsWork
        buttons={
          <>
            {cancel}
            <button type="button" onClick={onWithout}>
              Go on without it
            </button>
          </>
        }
      >
        <p>This would be lost when “{next}” opens:</p>
        <ul>
          {unfinished.map((each) => (
            <li key={each}>{each}</li>
          ))}
        </ul>
      </Dialog>
    );
  }
  const isRefused = saving.place === "browser";
  const isNamed = story.title.trim() !== "";
  return (
    <Dialog
      key="unsafe"
      title={`Keep “${title}” first?`}
      onClose={onClose}
      holdsWork
      buttons={
        <>
          {cancel}
          <button
            type="button"
            onClick={() => {
              const words = onDownload();
              setWasDownloaded(words !== null);
              if (words !== null) setSaid(`${words} Look whether it is there before you go on.`);
            }}
          >
            Download story
          </button>
          {isSafe ? (
            <button type="button" onClick={onOpen}>
              Open “{next}”
            </button>
          ) : (
            <>
              {isRefused ? (
                <button
                  type="button"
                  onClick={() =>
                    void onTryAgain().then((isKept) => {
                      if (!isKept) setSaid("It still can’t be kept.");
                    })
                  }
                >
                  Try again
                </button>
              ) : (
                <button type="button" onClick={onOpen}>
                  Open without saving
                </button>
              )}
              {!isRefused && isNamed && (
                <button type="button" onClick={() => void onSave()}>
                  Save story
                </button>
              )}
            </>
          )}
        </>
      }
    >
      {!(isSafe && wasDownloaded) && (
        <p>
          {whyNot(saving)} What you changed in “{title}” would be lost when “{next}” opens.
        </p>
      )}
      <output className={styles.said}>{said}</output>
    </Dialog>
  );
}

function whyNot({ place, failed }: AutosaveState): string {
  if (place === "off") return "Autosave is off.";
  if (place === "tab") return "Autosave keeps one story in this tab, and no copy in the browser.";
  return failed?.isFull === false
    ? "This browser refuses to keep a copy."
    : "This browser has no room for all of the story.";
}
