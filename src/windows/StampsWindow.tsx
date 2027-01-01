import { useEffect, useId, useState } from "react";
import { allHaveStamp, clearStamps, countStamps } from "../model/stampLinks.ts";
import { newStamp, STAMP_LOOKS, STAMPS, type StampKind } from "../model/stamps.ts";
import look from "../ui/Stamps.module.css";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow } from "./FloatingWindow.tsx";
import styles from "./StampsWindow.module.css";
import type { Stamping } from "./useStamping.ts";

interface StampsWindowProps extends Pick<ViewProps, "story" | "change"> {
  readonly stamping: Stamping;
  /** The ids of the scenes that are selected in the open view. */
  readonly selected: readonly string[];
}

const START = { x: 24, y: 120, width: 260, height: 520 };
const LIMITS = { min: { width: 220, height: 200 }, max: { width: 480, height: 800 } };

/** A sheet of stamps to put on scenes, in any view. */
export function StampsWindow({ story, change, stamping, selected }: StampsWindowProps) {
  const hintId = useId();
  const { picked, pick, words, setWords, dimmedBy, setDimmedBy, said, focusCount } = stamping;
  const scenes = story.scenes.filter(({ id }) => selected.includes(id));
  // Then a stamp goes on all of them at once. One that was picked before can still be put down.
  const isForAll = picked === null && scenes.length > 1;
  return (
    <FloatingWindow
      label="Stamps"
      title="STAMPS"
      name="stamps"
      start={START}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={stamping.close}
      onEscape={() => (picked === null ? stamping.close() : pick(null))}
    >
      <div className={styles.sheet}>
        <p aria-hidden="true" className={styles.postage}>
          ★ POSTAGE ★
        </p>
        <fieldset aria-label="Stamps to pick" aria-describedby={hintId} className={styles.kinds}>
          {STAMPS.map((kind, i) => (
            <button
              key={kind}
              type="button"
              data-first={i === 0 ? true : undefined}
              data-stamp={kind}
              aria-label={STAMP_LOOKS[kind].name}
              title={STAMP_LOOKS[kind].name}
              aria-pressed={
                isForAll ? allHaveStamp(story, scenes, newStamp(kind, words)) : kind === picked
              }
              className={look.stamp}
              onClick={() => {
                if (isForAll) stamping.stampAll(kind, selected);
                else pick(kind === picked ? null : kind);
              }}
            >
              {STAMP_LOOKS[kind].sign}
            </button>
          ))}
        </fieldset>
        <p id={hintId}>{hint(picked, isForAll ? scenes.length : 0)}</p>
        <output className={styles.said}>{said}</output>
        <label>
          Stamp text (for Aa)
          <input
            type="text"
            autoComplete="off"
            value={words}
            onChange={({ target }) => setWords(target.value)}
          />
        </label>
        <label>
          Dim scenes without
          <select
            value={dimmedBy ?? ""}
            onChange={({ target }) =>
              setDimmedBy(STAMPS.find((kind) => kind === target.value) ?? null)
            }
          >
            <option value="">No dimming</option>
            {STAMPS.map((kind) => (
              <option key={kind} value={kind}>
                {STAMP_LOOKS[kind].sign} {STAMP_LOOKS[kind].name}
              </option>
            ))}
          </select>
        </label>
        <Placed number={countStamps(story)} onClear={() => change(clearStamps)} />
      </div>
    </FloatingWindow>
  );
}

function hint(picked: StampKind | null, selected: number): string {
  if (picked !== null) return "Click a scene to place this stamp. Click it again to remove it.";
  return selected > 1
    ? `${count(selected, "scene")} are selected. Choose a stamp to put it on all of them. If all have it, it is removed.`
    : "Pick a stamp, then click scenes. With none picked, double-click a stamp to remove it.";
}

/** How long the question waits for an answer, in milliseconds. */
const WAIT = 6000;

interface PlacedProps {
  readonly number: number;
  readonly onClear: () => void;
}

function Placed({ number, onClear }: PlacedProps) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const timer = setTimeout(() => setAsking(false), WAIT);
    return () => clearTimeout(timer);
  }, [asking]);
  return (
    <div className={styles.placed}>
      <span>{number} PLACED</span>
      <button
        type="button"
        aria-expanded={asking}
        aria-disabled={number === 0}
        onClick={() => setAsking(number > 0 && !asking)}
      >
        CLEAR STAMPS
      </button>
      {asking && number > 0 && (
        <fieldset aria-label="Clear stamps" className={styles.question}>
          <output>
            {number === 1 ? "Remove the stamp?" : `Remove all ${count(number, "stamp")}?`}
          </output>
          <button
            type="button"
            onClick={() => {
              setAsking(false);
              onClear();
            }}
          >
            Yes, remove all
          </button>
          <button type="button" onClick={() => setAsking(false)}>
            Cancel
          </button>
        </fieldset>
      )}
    </div>
  );
}
