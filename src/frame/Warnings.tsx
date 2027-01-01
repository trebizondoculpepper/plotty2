import { useEffectEvent, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Details } from "../storage/saves.ts";
import { TechnicalDetails } from "./TechnicalDetails.tsx";
import styles from "./AutosaveNews.module.css";

/** One thing that is wrong, in one paragraph. */
export interface Trouble {
  /** What it is about. One that wasn't there before is news, and is told. */
  readonly ids: readonly string[];
  readonly heading: string;
  /** What it affects, what is known about the work, and what to do. */
  readonly words: string;
}

/** A warning of a loss. What is told never holds words of the story, other than names. */
export interface Warning {
  /** What it comes from, such as autosave. There is one warning of each. */
  readonly id: string;
  /** At least one. */
  readonly troubles: readonly Trouble[];
  /** The buttons that help, and what came of them. */
  readonly ways?: ReactNode;
  readonly technical?: Details;
  /** For one that is over once it is read. A danger that lasts has none. */
  readonly onClose?: () => void;
}

interface WarningsProps {
  readonly all: readonly Warning[];
  /** Called when the last warning goes, and with it what had the focus. */
  readonly onGone: () => void;
}

/**
 * The warnings that show in every view. Each is told once, opens and goes by itself, and leaves the
 * others as they are.
 */
export function Warnings({ all, onGone }: WarningsProps) {
  const region = useRef<HTMLElement>(null);
  /** Where the warning stood that went with the focus. */
  const lost = useRef<number | null>(null);
  // Only now are those on the page that came in its place, and those gone that went with it.
  useLayoutEffect(() => {
    const at = lost.current;
    if (at === null) return;
    lost.current = null;
    const boxes = region.current?.children ?? [];
    const next = boxes[Math.min(at, boxes.length - 1)]?.querySelector("button");
    if (next) next.focus();
    else onGone();
  });
  if (all.length === 0) return null;
  return (
    <section ref={region} aria-label="Warnings">
      {all.map((warning) => (
        <WarningBox
          key={warning.id}
          warning={warning}
          isAlone={all.length === 1}
          onLost={(at) => {
            lost.current = at;
          }}
        />
      ))}
    </section>
  );
}

interface WarningBoxProps {
  readonly warning: Warning;
  /** Otherwise its buttons say what they are about. */
  readonly isAlone: boolean;
  /** Called when it goes with the focus, with its place among the others. */
  readonly onLost: (at: number) => void;
}

function WarningBox({ warning, isAlone, onLost }: WarningBoxProps) {
  const { troubles, ways, technical, onClose } = warning;
  const ids = troubles.flatMap((trouble) => trouble.ids);
  const words = troubles.map((trouble) => `${trouble.heading} ${trouble.words}`).join(" ");
  const [was, setWas] = useState({ ids, words });
  /** How often there was something new, such as another picture without room. */
  const [news, setNews] = useState(0);
  const [isOpen, setIsOpen] = useState(true);
  /** Only news is an alert. Otherwise showing the details would be said as one again. */
  const [isAlert, setIsAlert] = useState(true);
  if (words !== was.words || ids.join(" ") !== was.ids.join(" ")) {
    const isNew = ids.some((id) => !was.ids.includes(id));
    setWas({ ids, words });
    setIsAlert(isNew);
    if (isNew) {
      setNews(news + 1);
      setIsOpen(true);
    }
  }
  const details = useId();
  const about = isAlone ? undefined : troubles.map(({ heading }) => heading).join(" ");
  const named = (name: string) => (about === undefined ? undefined : `${name}: ${about}`);

  const box = useRef<HTMLDivElement>(null);
  const lose = useEffectEvent(onLost);
  // It can go by itself while one of its buttons has the focus.
  useLayoutEffect(() => {
    const here = box.current;
    return () => {
      if (!here?.contains(document.activeElement)) return;
      lose([...(here.parentElement?.children ?? [])].indexOf(here));
    };
  }, []);

  const toggle = isOpen ? "Hide details" : "Show details";
  return (
    <div ref={box} data-warning={warning.id} data-small={!isOpen} className={styles.notice}>
      <div key={news} id={details} role={isAlert ? "alert" : undefined}>
        {troubles.map((trouble) => (
          <p key={trouble.heading}>
            <strong>{trouble.heading}</strong>
            {isOpen && ` ${trouble.words}`}
          </p>
        ))}
      </div>
      <div className={styles.row}>
        {ways}
        {onClose && (
          <button type="button" aria-label={named("Got it")} onClick={onClose}>
            Got it
          </button>
        )}
        <button
          type="button"
          aria-label={named(toggle)}
          aria-expanded={isOpen}
          aria-controls={details}
          onClick={() => {
            setIsOpen(!isOpen);
            setIsAlert(false);
          }}
        >
          {toggle}
        </button>
      </div>
      {isOpen && technical && <TechnicalDetails details={technical} about={about} />}
    </div>
  );
}
