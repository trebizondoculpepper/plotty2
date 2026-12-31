import { useEffect, useRef, useState } from "react";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import type { Save } from "../storage/saves.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { count } from "../ui/words.ts";
import styles from "./SaveHistory.module.css";

/** How many show at first, and how many more each time. */
const PAGE = 50;

const PLACES: Readonly<Record<Save["to"], string>> = {
  browser: "Autosave, in this browser",
  tab: "Autosave, in this tab only",
  file: "Save story, to a file",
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
      return to === "file" ? "Handed to the browser to download." : "Saved.";
    case "partly":
      return "Saved without some pictures. The browser had no room for them.";
    case "full":
      return "Not saved. The browser had no room left.";
    case "refused":
      return to === "file"
        ? "Not saved. The browser couldn’t make the file."
        : "Not saved. The browser refused to keep it.";
  }
}

const isKept = ({ outcome }: Save) => outcome === "saved" || outcome === "partly";

function timeOf({ at }: Save): string {
  return new Date(at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "medium" });
}

/** The first thing that somebody who looks here wants to know. */
function summaryOf(saves: readonly Save[]): string {
  const copies = saves.filter(({ to }) => to !== "file");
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

interface SaveHistoryProps {
  readonly autosave: Autosave;
  readonly saving: AutosaveState;
  readonly onClose: () => void;
}

/** What came of saving this story. What is added while it is open comes in without a word. */
export function SaveHistory({ autosave, saving, onClose }: SaveHistoryProps) {
  const [saves, setSaves] = useState<readonly Save[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let isOver = false;
    void autosave.saves().then((found) => {
      if (!isOver) setSaves(found);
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

  if (!saves) return null;
  const older = saves.length - shown;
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
        {summaryOf(saves)}
      </p>
      {saves.length > 0 && (
        <>
          <h3 className={styles.heading}>
            {older > 0
              ? `The newest ${shown.toLocaleString("en")} of ${count(saves.length, "save")}`
              : count(saves.length, "save")}
          </h3>
          <ol ref={list} className={styles.list}>
            {saves.slice(0, shown).map((save) => (
              <li key={save.id} tabIndex={-1}>
                <time dateTime={new Date(save.at).toISOString()}>{timeOf(save)}</time>
                <span>
                  {PLACES[save.to]}: <b>{outcomeOf(save)}</b>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className={styles.about}>{KEEPING[saving.place]} It holds no words of the story.</p>
    </Dialog>
  );
}
