import { useId, useState } from "react";
import { Dialog } from "./Dialog.tsx";
import styles from "./Illustrate.module.css";

interface ReviewPictureProps {
  /** What it is of, such as "Mara". */
  readonly name: string;
  readonly image: string;
  /** What it was made from, which the words about it begin with. */
  readonly source: string;
  readonly onKeep: (shows: string) => void;
  readonly onDiscard: () => void;
}

/** A picture that was made and isn't in the story yet. The author describes it, and keeps it or not. */
export function ReviewPicture({ name, image, source, onKeep, onDiscard }: ReviewPictureProps) {
  const [shows, setShows] = useState(source);
  const [problem, setProblem] = useState("");
  const about = useId();
  const trouble = useId();
  const isEmpty = shows.trim() === "";
  return (
    <Dialog
      title={`New picture of ${name}`}
      // It can have cost money, so nothing but a button throws it away.
      onClose={() => setProblem("Keep or discard the picture first.")}
      holdsWork
      buttons={
        <>
          <button type="button" onClick={onDiscard}>
            Discard
          </button>
          <button
            type="button"
            aria-disabled={isEmpty}
            aria-describedby={trouble}
            onClick={() => {
              if (isEmpty) setProblem("Say what the picture shows before you keep it.");
              else onKeep(shows);
            }}
          >
            Keep
          </button>
        </>
      }
    >
      <div className={styles.parts}>
        {/* The field below says what it shows. */}
        <img src={image} alt="" className={styles.result} />
        <label className={styles.part}>
          What the picture shows
          <textarea
            data-focus-first
            rows={5}
            aria-describedby={about}
            value={shows}
            onChange={({ target }) => {
              setShows(target.value);
              setProblem("");
            }}
          />
        </label>
        <p id={about}>
          This is for anyone who can’t see it. It begins with the text that the picture was made
          from. Correct it, so that it says what is really there. Your own description stays as it
          is.
        </p>
        <output id={trouble}>{problem}</output>
      </div>
    </Dialog>
  );
}
