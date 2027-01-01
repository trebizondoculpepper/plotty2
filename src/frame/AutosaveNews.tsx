import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Story } from "../model/story.ts";
import { picturedNames } from "../model/pictures.ts";
import { divisionOf } from "../model/storyKind.ts";
import { detailsOf } from "../reports/details.ts";
import type { Details } from "../storage/saves.ts";
import { note } from "../reports/reports.ts";
import type { Autosave, AutosaveState, CopyProblem } from "../state/autosave.ts";
import { originOf } from "../state/history.ts";
import { count, listed } from "../ui/words.ts";
import { Mistakes } from "./Mistakes.tsx";
import { TechnicalDetails } from "./TechnicalDetails.tsx";
import styles from "./AutosaveNews.module.css";

interface AutosaveTroubleProps {
  readonly autosave: Autosave;
  readonly state: AutosaveState;
  readonly story: Story;
  readonly onSaveFile: () => void;
  /** Called when the message goes, and with it what had the focus. */
  readonly onGone: () => void;
}

/** Says in every view that no copy can be kept, or no whole one, until one can again. */
export function AutosaveTrouble({
  autosave,
  state,
  story,
  onSaveFile,
  onGone,
}: AutosaveTroubleProps) {
  // One that was deleted since then is missed by nobody.
  const leftOut = state.leftOut.filter((id) => story.pictures.some((each) => each.id === id));
  const { unkept, noSnapshot } = state;
  const troubles =
    state.place === "off" || state.gone
      ? []
      : state.failed
        ? ["failed"]
        : [
            ...leftOut,
            ...(unkept > 0 ? [`undo ${state.trims}`] : []),
            ...(noSnapshot ? ["snapshot"] : []),
          ];
  const isTrouble = troubles.length > 0;
  /** Changes with the words. */
  const trouble = isTrouble ? [...troubles, unkept].join(" ") : "";
  const pictures = listed(picturedNames(story, leftOut).map((name) => `“${name}”`));
  const [was, setWas] = useState<{ trouble: string; all: readonly string[] }>({
    trouble: "",
    all: [],
  });
  /** How often there was something new, such as another picture without room. */
  const [news, setNews] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  /** Only news is an alert. Otherwise showing the details would be said as one again. */
  const [isAlert, setIsAlert] = useState(true);
  const [tries, setTries] = useState(0);
  /** The story that had the trouble last. */
  const [troubled, setTroubled] = useState<Story | null>(null);
  if (trouble !== was.trouble) {
    const isNew = troubles.some((each) => !was.all.includes(each));
    setWas({ trouble, all: troubles });
    setIsAlert(isNew);
    if (isNew) {
      setNews(news + 1);
      setIsOpen(true);
      setTries(0);
    }
    if (isTrouble) setTroubled(originOf(story));
  }
  const details = useId();

  const hasFailed = state.failed !== null;
  useEffect(() => {
    if (hasFailed) note("Autosave can’t keep a copy");
  }, [hasFailed]);

  async function retry() {
    if (!(await autosave.retry())) setTries((before) => before + 1);
  }

  return (
    <>
      <output className={styles.unseen}>
        {troubled === originOf(story) &&
          !isTrouble &&
          state.savedAt !== null &&
          "Autosave works again."}
      </output>
      {isTrouble && (
        <Trouble isSmall={!isOpen} onGone={onGone}>
          <div key={news} id={details} role={isAlert ? "alert" : undefined}>
            {state.failed && (
              <p>
                <strong>Autosave is unavailable.</strong>
                {isOpen &&
                  " This browser refuses to keep a copy, for example because it is full. Download the story to keep your work."}
              </p>
            )}
            {!state.failed && leftOut.length > 0 && (
              <p>
                <strong>Not every picture is autosaved.</strong>
                {isOpen && (
                  <>
                    {" "}
                    This browser has no room for{" "}
                    {leftOut.length === 1
                      ? "a picture"
                      : `${leftOut.length.toLocaleString("en")} pictures`}{" "}
                    of {pictures}. {unkept > 0 ? "The rest of the story" : "Everything else"} is
                    kept. Download the story to keep all of it.
                  </>
                )}
              </p>
            )}
            {!state.failed && unkept > 0 && (
              <p>
                <strong>Not every step of Undo is kept.</strong>
                {isOpen && (
                  <>
                    {" "}
                    This browser is full, or refuses to keep them. Once Plotty closes, the oldest{" "}
                    {unkept === 1 ? "step" : count(unkept, "step")} can’t be undone any more.
                    {leftOut.length === 0 && " Your story itself is kept."}
                  </>
                )}
              </p>
            )}
            {!state.failed && noSnapshot && (
              <p>
                <strong>No earlier state could be kept.</strong>
                {isOpen && (
                  <>
                    {" "}
                    While you write, Plotty keeps how your story was every few minutes. This browser
                    is full, or refuses to keep that.
                    {leftOut.length === 0 && " Your story itself is kept as it is now."}
                  </>
                )}
              </p>
            )}
          </div>
          <div className={styles.row}>
            <button type="button" onClick={() => void retry()}>
              Try again
            </button>
            <button type="button" onClick={onSaveFile}>
              Download story
            </button>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={details}
              onClick={() => {
                setIsOpen(!isOpen);
                setIsAlert(false);
              }}
            >
              {isOpen ? "Hide details" : "Show details"}
            </button>
            <output>{tries > 0 && <span key={tries}>It still can’t be kept.</span>}</output>
          </div>
          {isOpen && <TechnicalDetails details={technicalOf(state, leftOut.length > 0)} />}
        </Trouble>
      )}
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

interface TroubleProps {
  readonly name?: string;
  readonly isSmall: boolean;
  readonly onGone: () => void;
  readonly children: ReactNode;
}

/** It can go by itself while one of its buttons has the focus. */
function Trouble({ name = "Autosave problem", isSmall, onGone, children }: TroubleProps) {
  const section = useRef<HTMLElement>(null);
  const leave = useEffectEvent(onGone);
  useLayoutEffect(() => {
    const here = section.current;
    return () => {
      if (here?.contains(document.activeElement)) leave();
    };
  }, []);
  return (
    <section ref={section} aria-label={name} data-small={isSmall} className={styles.notice}>
      {children}
    </section>
  );
}

interface TrashNewsProps {
  readonly gone: NonNullable<AutosaveState["gone"]>;
  /** Gives whether the story is kept again. */
  readonly onRestore: () => Promise<boolean>;
  readonly onSaveFile: () => void;
  /** Called when the message goes, and with it what had the focus. */
  readonly onGone: () => void;
}

/** Says that another tab moved the story that is open here to Trash, or deleted it there. */
export function TrashNews({ gone, onRestore, onSaveFile, onGone }: TrashNewsProps) {
  const [tries, setTries] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const restore = async () => {
    if (isBusy) return;
    setIsBusy(true);
    const isKept = await onRestore();
    setIsBusy(false);
    if (!isKept) setTries((before) => before + 1);
  };
  return (
    <Trouble isSmall={false} onGone={onGone} name="Story in Trash">
      <p key={gone} role="alert">
        {gone === "trash" ? (
          <>
            <strong>Another tab moved this story to Trash.</strong> What you see here is still in
            this tab, and isn’t autosaved.
          </>
        ) : (
          <>
            <strong>Another tab deleted this story for good.</strong> It is only in this tab now,
            and isn’t autosaved.
          </>
        )}
      </p>
      <div className={styles.row}>
        {/* It keeps the focus meanwhile. */}
        <button type="button" aria-disabled={isBusy} onClick={() => void restore()}>
          {gone === "trash" ? "Restore" : "Keep it as a story"}
        </button>
        <button type="button" onClick={onSaveFile}>
          Download story
        </button>
        <output>
          {isBusy
            ? "Keeping the story…"
            : tries > 0 && <span key={tries}>It still can’t be kept.</span>}
        </output>
      </div>
    </Trouble>
  );
}

interface LostStepsProps {
  readonly steps: number;
  readonly onSeen: () => void;
}

/** Says that steps were gone when the story opened. */
export function LostSteps({ steps, onSeen }: LostStepsProps) {
  return (
    <section aria-label="Undo" className={styles.notice}>
      <p role="alert">
        <strong>{count(steps, "step")} from before can’t be undone or redone any more.</strong> This
        browser doesn’t have {steps === 1 ? "it" : "them"} any more, or can’t read{" "}
        {steps === 1 ? "it" : "them"}. Your story opened from its copy.
      </p>
      <div className={styles.row}>
        <button type="button" onClick={onSeen}>
          OK
        </button>
      </div>
    </section>
  );
}

interface AutosaveNewsProps {
  readonly autosave: Autosave;
  /** Opens System settings at the choice for autosave. */
  readonly onSettings: () => void;
  /** Called when the message goes, and with it what had the focus. */
  readonly onGone: () => void;
}

/** Says once that copies are kept, where, and where that can be changed. */
export function AutosaveNews({ autosave, onSettings, onGone }: AutosaveNewsProps) {
  return (
    <section aria-label="About autosave" className={styles.notice}>
      <p>
        Autosave is on. A copy of your work is saved in this browser on this device. You can turn
        autosave off in{" "}
        <button type="button" aria-haspopup="dialog" className={styles.link} onClick={onSettings}>
          System settings
        </button>
        .
      </p>
      <div className={styles.row}>
        <button
          type="button"
          onClick={() => {
            autosave.tell();
            onGone();
          }}
        >
          Got it
        </button>
      </div>
    </section>
  );
}

interface CopyProblemsProps {
  readonly problems: readonly CopyProblem[];
  /** The story as it opened. */
  readonly story: Story;
  readonly autosave: Autosave;
  /** Called when the message goes, and with it what may have had the focus. */
  readonly onGone: () => void;
}

/** Says what was wrong with copies when the page opened, and what is there now. */
export function CopyProblems({ problems, story, autosave, onGone }: CopyProblemsProps) {
  const [seen, setSeen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const details = useId();
  if (seen || problems.length === 0) return null;
  const mistakes = problems.flatMap(({ why }) => (typeof why === "string" ? [] : (why ?? [])));
  const recovered = mistakes.length > 0;
  return (
    <section aria-label="Autosaved copies" className={styles.notice}>
      <div role="alert">
        {problems.map(({ name, stays, why }, i) => (
          // The list never changes, and two stories can have one name.
          // oxlint-disable-next-line react/no-array-index-key
          <p key={i}>
            <strong>
              {why === null
                ? `“${name}” is still where older versions of Plotty kept it.`
                : typeof why === "string"
                  ? `The copy of “${name}” in this browser can’t be opened.`
                  : `“${name}” was recovered, but not all of it.`}
            </strong>{" "}
            {why === null
              ? "This browser refuses to keep it beside your other stories, for example because it is full. Plotty tries again each time it opens."
              : typeof why === "string"
                ? why
                : recoveredWords(story, why.length)}{" "}
            {STAYS[stays ?? "no"]}
          </p>
        ))}
      </div>
      <div className={styles.row}>
        {recovered && (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? details : undefined}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? "Hide details" : "Show details"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            autosave.accept();
            setSeen(true);
            onGone();
          }}
        >
          {recovered ? "Continue with recovered story" : "OK"}
        </button>
      </div>
      {isOpen && <Mistakes id={details} mistakes={mistakes} />}
    </section>
  );
}

const STAYS = {
  browser: "The copy itself is unchanged. “Open story” in the menu lists it.",
  tab: "The copy itself is unchanged until this tab closes. “Open story” in the menu lists it.",
  no: "This tab has no room to keep the copy too, so your next change replaces it.",
};

function recoveredWords({ kind, chapters, scenes, tags, ideas }: Story, wrong: number): string {
  const parts: readonly (readonly [number, string])[] = [
    [chapters.length, divisionOf({ kind }).one],
    [scenes.length, "scene"],
    [tags.length, "tag"],
    [ideas.length, "idea"],
  ];
  const there = listed(
    parts.flatMap(([number, thing]) => (number > 0 ? [count(number, thing)] : [])),
  );
  const what = wrong === 1 ? "1 thing was" : `${wrong.toLocaleString("en")} things were`;
  return `It opened with ${there}. ${what} left out or replaced, as the details say.`;
}
