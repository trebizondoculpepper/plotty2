import { useEffect, useState } from "react";
import { note } from "../reports/reports.ts";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import styles from "./AutosaveNews.module.css";

interface AutosaveTroubleProps {
  readonly autosave: Autosave;
  readonly state: AutosaveState;
  readonly onSaveFile: () => void;
  /** Called when the message goes, and with it what may have had the focus. */
  readonly onGone: () => void;
}

/** Says in every view that no copy can be kept, until one can again. */
export function AutosaveTrouble({ autosave, state, onSaveFile, onGone }: AutosaveTroubleProps) {
  const isTrouble = state.failed && state.place !== "off";
  const [was, setWas] = useState(false);
  const [isSeen, setIsSeen] = useState(false);
  const [tries, setTries] = useState(0);
  if (isTrouble !== was) {
    setWas(isTrouble);
    setIsSeen(false);
    setTries(0);
  }
  const [hadTrouble, setHadTrouble] = useState(false);
  if (isTrouble && !hadTrouble) setHadTrouble(true);

  useEffect(() => {
    if (isTrouble) note("Autosave can’t keep a copy");
  }, [isTrouble]);

  async function retry() {
    if (await autosave.retry()) onGone();
    else setTries((before) => before + 1);
  }

  return (
    <>
      <output className={styles.unseen}>
        {hadTrouble && !isTrouble && state.place !== "off" && "Autosave works again."}
      </output>
      {isTrouble && !isSeen && (
        <section aria-label="Autosave problem" className={styles.notice}>
          <p role="alert">
            <strong>Autosave is unavailable.</strong> This browser refuses to keep a copy, for
            example because it is full. Save the story to a file to keep your work.
          </p>
          <div className={styles.row}>
            <button type="button" onClick={() => void retry()}>
              Try again
            </button>
            <button type="button" onClick={onSaveFile}>
              Save story
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSeen(true);
                onGone();
              }}
            >
              OK
            </button>
            <output>{tries > 0 && <span key={tries}>It still can’t be kept.</span>}</output>
          </div>
        </section>
      )}
    </>
  );
}

/** Says once that copies are kept, and where. */
export function AutosaveNews({ autosave }: { readonly autosave: Autosave }) {
  return (
    <section aria-label="About autosave" className={styles.notice}>
      <p>
        Autosave is on: a copy of your work is now kept in this browser, on this device only. Using
        a shared computer? Keep it to this tab only, or turn it off.
      </p>
      <div className={styles.row}>
        <button type="button" onClick={() => autosave.choosePlace("tab")}>
          This tab only
        </button>
        <button type="button" onClick={() => autosave.choosePlace("off")}>
          Turn autosave off
        </button>
        <button type="button" onClick={autosave.tell}>
          Got it
        </button>
      </div>
    </section>
  );
}

/** Says what was wrong with copies when the page opened. */
export function CopyProblems({ problems }: { readonly problems: readonly string[] }) {
  const [seen, setSeen] = useState(false);
  if (seen || problems.length === 0) return null;
  return (
    <section aria-label="Autosaved copies" className={styles.notice}>
      <div role="alert">
        {problems.map((problem) => (
          <p key={problem}>{problem}</p>
        ))}
      </div>
      <button type="button" onClick={() => setSeen(true)}>
        OK
      </button>
    </section>
  );
}
