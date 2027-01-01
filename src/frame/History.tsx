import { useEffect, useRef, useState } from "react";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import { rowsOf, type HistoryRow } from "../state/historyRows.ts";
import type { Attempt } from "../storage/attempts.ts";
import { isAutosave, isRequest, isSave, type Entry, type Save } from "../storage/saves.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { count as countWords } from "../ui/words.ts";
import { TechnicalDetails } from "./TechnicalDetails.tsx";
import styles from "./History.module.css";

/** How many show at first, and how many more each time. */
const PAGE = 50;

const PLACES: Readonly<Record<Save["to"], string>> = {
  browser: "Autosave, in this browser",
  tab: "Autosave, in this tab only",
  // As it was called when these were written down.
  file: "Save story, to a file",
  download: "Download story",
  version: "Save story, in My Stories on this browser",
};

const KEEPING: Readonly<Record<AutosaveState["place"], string>> = {
  browser:
    "This list is about this story alone. It is kept on this device with its autosaved copy.",
  tab: "This list is about this story alone. It is gone when the tab closes.",
  off: "Autosave is off, so what is added to this list now is gone when the page closes.",
};

function outcomeOf({ to, outcome }: Save): string {
  switch (outcome) {
    case "saved":
      // A page can’t know whether a download arrived.
      return to === "file" || to === "download" ? "Handed to the browser to download." : "Saved.";
    case "partly":
      return "Saved without some pictures. The browser had no room for them.";
    case "full":
      return "Not saved. The browser had no room left.";
    case "refused":
      if (to === "download") return "Not downloaded. The browser couldn’t make the file.";
      return to === "file"
        ? "Not saved. The browser couldn’t make the file."
        : "Not saved. The browser refused to keep it.";
  }
}

const REASONS: Readonly<Record<NonNullable<Attempt["reason"]>, string>> = {
  offline: "There was no connection.",
  refused: "The service refused it.",
  limit: "A limit was reached.",
  other: "The reason isn’t known.",
};

function requestOutcome({ outcome, reason }: Attempt): string {
  if (outcome === "succeeded") return "Succeeded.";
  if (outcome === "cancelled") return "Cancelled. It can still have cost something.";
  return `Failed. ${REASONS[reason ?? "other"]}`;
}

/** What the service didn’t say is called unknown, so that no cost never looks like no charge. */
function requestDetails({ count, width, height, tokens, cost, ...asked }: Attempt): string {
  const many = count === null ? "an unknown number of pictures" : countWords(count, "picture");
  const size = width === null || height === null ? "size unknown" : `${width} by ${height} pixels`;
  const seconds = (asked.took / 1000).toLocaleString("en", { maximumFractionDigits: 1 });
  const price = cost?.toLocaleString("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 6,
  });
  return [
    `Attempt ${asked.attempt}`,
    `Model: ${asked.model ?? "unavailable"}`,
    `Asked for: ${many}, ${size}`,
    `Time: ${seconds} seconds`,
    `Usage: ${tokens === null ? "unknown" : countWords(tokens, "token")}`,
    `Cost: ${price ?? "unknown"}`,
    `Request ID: ${asked.request ?? "unavailable"}`,
  ]
    .map((each) => `${each}.`)
    .join(" ");
}

const isKept = ({ outcome }: Save) => outcome === "saved" || outcome === "partly";

function timeOf({ at }: Entry): string {
  return new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "medium" });
}

const entriesWords = ({ length }: readonly HistoryRow[]) =>
  `${length.toLocaleString("en")} ${length === 1 ? "entry" : "entries"}`;

const timesWords = (times: number, first: Entry) =>
  times === 1 ? "" : ` ${times.toLocaleString("en")} times since ${timeOf(first)}.`;

/** The first thing that somebody who looks here wants to know. */
function summaryOf(entries: readonly Entry[]): string {
  const copies = entries.filter(isSave).filter(isAutosave);
  const last = copies.findIndex(isKept);
  const later = last < 0 ? copies : copies.slice(0, last);
  const tries = later.length.toLocaleString("en");
  const many =
    last < 0
      ? later.length === 1
        ? "try"
        : "tries"
      : later.length === 1
        ? "later one"
        : "later ones";
  const failed =
    later.length === 0 ? "" : ` ${tries} ${many} failed, the last at ${timeOf(later[0])}.`;
  if (last < 0) return `No autosave of this story has worked yet.${failed}`;
  return `The last autosave that worked was at ${timeOf(copies[last])}.${failed}`;
}

interface HistoryProps {
  readonly autosave: Autosave;
  readonly saving: AutosaveState;
  readonly onClose: () => void;
}

/** What was done to this story, and what came of saving it. What is added while it is open comes in without a word. */
export function History({ autosave, saving, onClose }: HistoryProps) {
  const [entries, setEntries] = useState<readonly Entry[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let isOver = false;
    void autosave.entries().then((found) => {
      if (!isOver) setEntries(found);
    });
    return () => {
      isOver = true;
    };
  }, [autosave, saving]);

  useEffect(() => {
    // The first of those that “Show older” brought.
    if (shown > PAGE)
      list.current?.querySelector<HTMLElement>(`li:nth-child(${shown - PAGE + 1})`)?.focus();
  }, [shown]);

  if (!entries) return null;
  const rows = rowsOf(entries);
  const older = rows.length - shown;
  return (
    <Dialog
      title="History"
      onClose={onClose}
      buttons={
        <>
          {older > 0 && (
            <button type="button" onClick={() => setShown(shown + PAGE)}>
              Show older
            </button>
          )}
          <button type="button" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <p tabIndex={-1} data-focus-first>
        {summaryOf(entries)}
      </p>
      {entries.length > 0 && (
        <>
          <h3 className={styles.heading}>
            {older > 0
              ? `The newest ${shown.toLocaleString("en")} of ${entriesWords(rows)}`
              : entriesWords(rows)}
          </h3>
          <ol ref={list} className={styles.list}>
            {rows.slice(0, shown).map(({ entry, times, first }) => (
              // The first stays the same when the failure goes on.
              <li key={first.id} tabIndex={-1}>
                <time dateTime={new Date(entry.at).toISOString()}>{timeOf(entry)}</time>
                {isRequest(entry) ? (
                  <>
                    <span>
                      Request for a picture: <b>{requestOutcome(entry)}</b>
                    </span>
                    <p className={styles.request}>{requestDetails(entry)}</p>
                  </>
                ) : isSave(entry) ? (
                  <span>
                    {PLACES[entry.to]}: <b>{outcomeOf(entry)}</b>
                    {timesWords(times, first)}
                  </span>
                ) : (
                  <span>
                    {entry.isDone ? entry.words : <b>{entry.words}</b>}
                    {entry.isUndone === true && <b> Undone.</b>}
                    {timesWords(times, first)}
                  </span>
                )}
                {entry.details && (
                  <div className={styles.details}>
                    <TechnicalDetails
                      details={entry.details}
                      about={`${isSave(entry) ? PLACES[entry.to] : entry.words.replace(/\.$/, "")}, ${timeOf(entry)}`}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
      <p className={styles.about}>
        {KEEPING[saving.place]} It has titles and names as they were at the time, and none of your
        texts or notes.
      </p>
    </Dialog>
  );
}
