import { useState } from "react";
import { Dialog } from "../ui/Dialog.tsx";
import { SLIDES } from "./slides.ts";
import styles from "./Slideshow.module.css";

/** Pictures of Plotty with a story that many know. They move only when the author asks, and change nothing. */
export function Slideshow({ onClose }: { readonly onClose: () => void }) {
  const [at, setAt] = useState(0);
  const { title, caption, picture, shows } = SLIDES[at];
  const isFirst = at === 0;
  const isLast = at === SLIDES.length - 1;
  return (
    <Dialog
      title="Plotty in action"
      isWide
      onClose={onClose}
      buttons={
        <>
          {/* At the ends they stay, so that the focus does too. */}
          <button
            type="button"
            aria-disabled={isFirst}
            className={styles.turn}
            onClick={() => !isFirst && setAt(at - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            data-focus-first
            aria-disabled={isLast}
            className={styles.turn}
            onClick={() => !isLast && setAt(at + 1)}
          >
            Next
          </button>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className={styles.slide}>
        {/* Each loads when it shows. Without the key the last one stays until the next is there. */}
        <img key={picture} src={picture} alt={shows} />
        <output className={styles.words}>
          <span>
            {at + 1} of {SLIDES.length}
          </span>
          <strong>{title}</strong>
          <span>{caption}</span>
        </output>
      </div>
    </Dialog>
  );
}
