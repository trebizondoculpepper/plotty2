import { useEffect, useId, useState } from "react";
import { allHaveStamp, countStamps, stampSign, stampTag, stampTags } from "../model/stamps.ts";
import { isTextStamp } from "../model/tags.ts";
import { addSix, hasSix } from "../model/utilityTags.ts";
import { stampLook } from "../ui/stampLook.ts";
import { ADD_USUAL, clearAll, NO_STAMPS } from "../ui/stampScenes.ts";
import look from "../ui/Stamps.module.css";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import styles from "./StampsWindow.module.css";
import { standOf } from "./inspectorPlaces.ts";
import { pickedName, type Stamping } from "./useStamping.ts";
import { Tip } from "../ui/Tip.tsx";

interface StampsWindowProps extends Pick<ViewProps, "story" | "change"> {
  readonly stamping: Stamping;
  /** The ids of the scenes that are selected in the open view. */
  readonly selected: readonly string[];
  readonly focusCount: number;
  readonly place: InspectorPlace;
  /** Gives the focus to the first stamp. */
  readonly onFirst: () => void;
  readonly onClose: () => void;
}

const LIMITS = { min: { width: 220, height: 200 }, max: { width: 480, height: 800 } };

/** A sheet of stamps to put on scenes, beside or over any view. */
export function StampsWindow(props: StampsWindowProps) {
  const { story, change, stamping, selected, focusCount, place, onFirst, onClose } = props;
  const hintId = useId();
  const { picked, pick, words, setWords, dimmedBy, setDimmedBy, said } = stamping;
  const scenes = story.scenes.filter(({ id }) => selected.includes(id));
  // Then a stamp goes on all of them at once. One that was picked before can still be put down.
  const isForAll = picked === null && scenes.length > 1;
  const stamps = stampTags(story);
  const text = stamps.find(isTextStamp);
  const hand = pickedName(story, picked);
  return (
    <FloatingWindow
      label="Stamps"
      title={hand === null ? "STAMPS" : `STAMPS: ${hand}`}
      about={hand ?? undefined}
      {...standOf("stamps")}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
      onEscape={() => (picked === null ? onClose() : pick(null))}
      holdsEscape={picked !== null}
      inspector={place}
    >
      <div className={styles.sheet}>
        <p aria-hidden="true" className={styles.postage}>
          ★ POSTAGE ★
        </p>
        <fieldset aria-label="Stamps to pick" aria-describedby={hintId} className={styles.kinds}>
          {stamps.map((tag, i) => (
            <Tip key={tag.id}>
              <button
                {...stampLook(tag)}
                type="button"
                data-first={i === 0 ? true : undefined}
                aria-label={tag.name}
                aria-pressed={isForAll ? allHaveStamp(scenes, tag, words) : tag.id === picked}
                className={look.stamp}
                onClick={() => {
                  if (isForAll) stamping.stampAll(tag.id, selected);
                  else pick(tag.id === picked ? null : tag.id);
                }}
              >
                <span aria-hidden="true">{stampSign(tag)}</span>
                {/* Stamps of the author's own often have the same sign. */}
                {tag.stamp === undefined && <small>{tag.name}</small>}
              </button>
            </Tip>
          ))}
        </fieldset>
        <p id={hintId}>
          {stamps.length === 0 ? NO_STAMPS : hint(picked !== null, isForAll ? scenes.length : 0)}
        </p>
        {!hasSix(story) && (
          <button
            type="button"
            data-first={stamps.length === 0 ? true : undefined}
            onClick={() => {
              change(addSix);
              // This button goes, and the first stamp gets the focus.
              onFirst();
            }}
          >
            {ADD_USUAL}
          </button>
        )}
        {/* The page tells a screen reader. */}
        <p className={styles.said}>{said}</p>
        {text && (
          <label>
            Stamp text (for {stampSign(text)})
            <input
              type="text"
              autoComplete="off"
              value={words}
              onChange={({ target }) => setWords(target.value)}
            />
          </label>
        )}
        <label>
          Dim scenes without
          <select
            value={stampTag(story, dimmedBy)?.id ?? ""}
            onChange={({ target }) => setDimmedBy(target.value === "" ? null : target.value)}
          >
            <option value="">No dimming</option>
            {stamps.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {stampSign(tag)} {tag.name}
              </option>
            ))}
          </select>
        </label>
        <Placed number={countStamps(story)} onClear={() => clearAll(story, change)} />
      </div>
    </FloatingWindow>
  );
}

function hint(hasPicked: boolean, selected: number): string {
  if (hasPicked) return "Click a scene to place this stamp. Click it again to remove it.";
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
