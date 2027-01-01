import { useEffectEvent, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import type { Autosave, AutosaveState, CopyProblem } from "../state/autosave.ts";
import { count, listed } from "../ui/words.ts";
import { Mistakes } from "./Mistakes.tsx";
import styles from "./AutosaveNews.module.css";

interface TroubleProps {
  readonly name: string;
  readonly onGone: () => void;
  readonly children: ReactNode;
}

/** It can go by itself while one of its buttons has the focus. */
function Trouble({ name, onGone, children }: TroubleProps) {
  const section = useRef<HTMLElement>(null);
  const leave = useEffectEvent(onGone);
  useLayoutEffect(() => {
    const here = section.current;
    return () => {
      if (here?.contains(document.activeElement)) leave();
    };
  }, []);
  return (
    <section ref={section} aria-label={name} className={styles.notice}>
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
    <Trouble onGone={onGone} name="Story in Trash">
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
