import { useEffect, useState } from "react";
import type { Story } from "../model/story.ts";
import { picturedNames } from "../model/pictures.ts";
import { detailsOf } from "../reports/details.ts";
import type { Details } from "../storage/saves.ts";
import { note } from "../reports/reports.ts";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import { originOf } from "../state/history.ts";
import { count, listed } from "../ui/words.ts";
import { Warnings, type Trouble, type Warning } from "./Warnings.tsx";
import styles from "./AutosaveNews.module.css";

interface StoryWarningsProps {
  readonly autosave: Autosave;
  readonly state: AutosaveState;
  readonly story: Story;
  readonly onSaveFile: () => void;
  /** Called when the last warning goes, and with it what had the focus. */
  readonly onGone: () => void;
}

/** Warns in every view of what puts the open story at risk. So far that is only autosave. */
export function StoryWarnings({ autosave, state, story, onSaveFile, onGone }: StoryWarningsProps) {
  // One that was deleted since then is missed by nobody.
  const leftOut = state.leftOut.filter((id) => story.pictures.some((each) => each.id === id));
  const troubles = autosaveTroubles(state, story, leftOut);
  const isTrouble = troubles.length > 0;
  /** The story that had the trouble last. */
  const [troubled, setTroubled] = useState<Story | null>(null);
  if (isTrouble && troubled !== originOf(story)) setTroubled(originOf(story));

  const hasFailed = state.failed !== null;
  useEffect(() => {
    if (hasFailed) note("Autosave can’t keep a copy");
  }, [hasFailed]);

  const warnings: readonly Warning[] = isTrouble
    ? [
        {
          id: "autosave",
          troubles,
          ways: (
            <AutosaveWays
              ids={troubles.flatMap(({ ids }) => ids)}
              onRetry={() => autosave.retry()}
              onSaveFile={onSaveFile}
            />
          ),
          technical: technicalOf(state, leftOut.length > 0),
        },
      ]
    : [];

  return (
    <>
      <output className={styles.unseen}>
        {troubled === originOf(story) &&
          !isTrouble &&
          state.savedAt !== null &&
          "Autosave works again."}
      </output>
      <Warnings all={warnings} onGone={onGone} />
    </>
  );
}

/** Why no copy can be kept, or no whole one. None while all is well. */
function autosaveTroubles(
  { place, gone, failed, unkept, trims, noSnapshot }: AutosaveState,
  story: Story,
  leftOut: readonly string[],
): readonly Trouble[] {
  if (place === "off" || gone) return [];
  if (failed) {
    return [
      {
        ids: ["failed"],
        heading: "Autosave is unavailable.",
        words:
          "This browser refuses to keep a copy, for example because it is full. Download the story to keep your work.",
      },
    ];
  }
  const troubles: Trouble[] = [];
  if (leftOut.length > 0) {
    const pictures = listed(picturedNames(story, leftOut).map((name) => `“${name}”`));
    const number =
      leftOut.length === 1 ? "a picture" : `${leftOut.length.toLocaleString("en")} pictures`;
    const rest = unkept > 0 ? "The rest of the story" : "Everything else";
    troubles.push({
      ids: leftOut,
      heading: "Not every picture is autosaved.",
      words: `This browser has no room for ${number} of ${pictures}. ${rest} is kept. Download the story to keep all of it.`,
    });
  }
  if (unkept > 0) {
    const steps = unkept === 1 ? "step" : count(unkept, "step");
    troubles.push({
      ids: [`undo ${trims}`],
      heading: "Not every step of Undo is kept.",
      words: `This browser is full, or refuses to keep them. Once Plotty closes, the oldest ${steps} can’t be undone any more.${leftOut.length === 0 ? " Your story itself is kept." : ""}`,
    });
  }
  if (noSnapshot) {
    troubles.push({
      ids: ["snapshot"],
      heading: "No earlier state could be kept.",
      words: `While you write, Plotty keeps how your story was every few minutes. This browser is full, or refuses to keep that.${leftOut.length === 0 ? " Your story itself is kept as it is now." : ""}`,
    });
  }
  return troubles;
}

interface AutosaveWaysProps {
  /** What is wrong. Something new makes the answer to the last try outdated. */
  readonly ids: readonly string[];
  /** Gives whether all is kept again. */
  readonly onRetry: () => Promise<boolean>;
  readonly onSaveFile: () => void;
}

function AutosaveWays({ ids, onRetry, onSaveFile }: AutosaveWaysProps) {
  const [tries, setTries] = useState(0);
  const [was, setWas] = useState(ids);
  if (ids.join(" ") !== was.join(" ")) {
    setWas(ids);
    if (ids.some((id) => !was.includes(id))) setTries(0);
  }
  async function retry() {
    if (!(await onRetry())) setTries((before) => before + 1);
  }
  return (
    <>
      <button type="button" onClick={() => void retry()}>
        Try again
      </button>
      <button type="button" onClick={onSaveFile}>
        Download story
      </button>
      <output>{tries > 0 && <span key={tries}>It still can’t be kept.</span>}</output>
    </>
  );
}

function technicalOf(
  { failed, savedAt, unkept, noSnapshot }: AutosaveState,
  lacksPictures: boolean,
): Details {
  if (failed) {
    const reason = failed.isFull ? "browser-full" : "browser-refused";
    return detailsOf({ operation: "autosave", reason, at: failed.at });
  }
  if (noSnapshot && !lacksPictures && unkept === 0) {
    const reason = noSnapshot.isFull ? "browser-full" : "browser-refused";
    return detailsOf({ operation: "keep an earlier state", reason, at: noSnapshot.at });
  }
  return lacksPictures
    ? detailsOf({ operation: "autosave pictures", reason: "browser-full", at: savedAt })
    : detailsOf({ operation: "autosave steps of Undo", reason: "undo-not-kept", at: savedAt });
}
