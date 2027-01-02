import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { ideaOfPassage } from "../../model/passages.ts";
import { allChapters } from "../../model/placement.ts";
import {
  findMatches,
  replaceMatches,
  type Danger,
  type Match,
  type ReplaceField,
} from "../../model/replaceWords.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Belonging, Story } from "../../model/story.ts";
import { divisionOf } from "../../model/storyKind.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { count as countUse } from "../../reports/reports.ts";
import { attempt } from "../../state/attempt.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import { useSaid } from "../../ui/useSaid.ts";
import { listed } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./FindReplace.module.css";
import { keyOfMatch, type Finding, type Where } from "./useFinding.ts";
import { scrollToWords, selectWords, useMarkedWords } from "./wordsInText.ts";
import { Tip } from "../../ui/Tip.tsx";

interface FindReplaceProps extends Pick<
  ViewProps,
  "story" | "change" | "onOpen" | "onInspectIdea"
> {
  readonly id: string;
  readonly finding: Finding;
  /** Whether a text of a scene is on the page. */
  readonly isOnPage: (scene: string, field: ReplaceField) => boolean;
  /** How much of the window is covered above the text, in pixels. */
  readonly covered: number;
  /** The author goes to the text, which the panel can lie over. */
  readonly onLeave: () => void;
  readonly onClose: () => void;
}

const FIELDS: readonly (readonly [ReplaceField, string])[] = [
  ["text", "Manuscript text"],
  ["precis", "Précis"],
  ["notes", "Notes in the Jotter"],
];
const FIELD_NAMES: Readonly<Record<ReplaceField, string>> = {
  text: "Manuscript text",
  precis: "Précis",
  notes: "Note",
};

const NOTHING = "Nothing is found.";

/** So many matches show at first, and with each press for more. The number is always that of all. */
const PAGE = 100;

/** Looks for words in some of the texts, and puts others in their place. */
export function FindReplace(props: FindReplaceProps) {
  const { id, story, change, finding, isOnPage, covered, onClose, onLeave } = props;
  const { asked, scene, chapter, wanted, matches, index, isSettled } = finding;
  const [said, say] = useSaid();
  const [limit, setLimit] = useState(PAGE);
  const [asking, setAsking] = useState<Match | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const own = useId();
  const namesOf = useMemo(() => placeNames(story), [story]);
  const active = index < 0 ? null : matches[index];
  useMarkedWords(active);

  useEffect(() => field.current?.focus(), []);

  const activeKey = active && keyOfMatch(active);
  useEffect(() => {
    if (activeKey === null) return;
    const row = results.current?.querySelector('[data-active="true"]');
    row?.scrollIntoView({ block: "nearest" });
  }, [activeKey]);

  const { one } = divisionOf(story);
  const chapterName = allChapters(story).find((each) => each.id === chapter);
  const places: readonly { kind: Where; name: string; why: string | null }[] = [
    { kind: "book", name: "The whole book", why: null },
    {
      kind: "chapter",
      name: chapterName ? `This ${one}: “${chapterTitle(chapterName, story)}”` : `This ${one}`,
      why: chapterName ? null : scene ? `“${sceneTitle(scene)}” is in none` : NO_SCENE,
    },
    {
      kind: "scene",
      name: scene ? `This scene: “${sceneTitle(scene)}”` : "This scene",
      why: scene ? null : NO_SCENE,
    },
  ];
  const place = places.find(({ kind }) => kind === asked.where) ?? places[0];
  const problem =
    asked.words === ""
      ? "Type the words to find."
      : asked.fields.length === 0
        ? "Choose at least one kind of text."
        : place.why !== null
          ? `${place.name} can’t be searched: ${place.why}.`
          : null;
  const chosen = matches.filter((match) => !finding.isLeftOut(match));
  const shown = Math.max(limit, Math.ceil((index + 1) / PAGE) * PAGE);
  const inFields = listed(
    FIELDS.filter(([each]) => asked.fields.includes(each)).map(([, name]) => name),
  );
  const found =
    problem ??
    `${matchesWords(matches.length)} in ${place.name.charAt(0).toLowerCase()}${place.name.slice(1)}${asked.where === "book" && asked.hasUnplaced ? " and the unplaced scenes" : ""}. Searched: ${inFields}.`;

  const ask = (next: Parameters<Finding["ask"]>[0]) => {
    say("");
    setLimit(PAGE);
    finding.ask(next);
  };

  /** Shows one of the matches, and gives the words that say which it is. */
  function goTo(all: readonly Match[], to: number): string {
    const match = all[to];
    finding.setAt(match);
    scrollToWords(match, covered);
    const { before, words, after } = match;
    return `${to + 1} of ${all.length}: ${namesOf(match)}. ${before}${words}${after}`;
  }

  /** Why there is nothing to do with the matches, or null when there is. */
  const nothing = problem ?? (isSettled && matches.length === 0 ? NOTHING : null);

  /** The matches of what is asked for now, also when the list isn't there yet. */
  const latest = () => (isSettled || problem !== null ? matches : findMatches(story, wanted));
  const isActive = (match: Match) =>
    finding.at !== null && keyOfMatch(match) === keyOfMatch(finding.at);

  function step(by: 1 | -1) {
    const all = latest();
    if (problem !== null || all.length === 0) {
      say(problem ?? NOTHING);
      return;
    }
    const { at } = finding;
    const now = all.findIndex(isActive);
    // What was there can be gone. Then it goes on from that place.
    const from = now >= 0 || at === null ? now : placeAfter(all, at, at.from) - 1;
    const next = by === 1 ? from + 1 : now >= 0 ? from - 1 : from;
    say(goTo(all, (next + all.length) % all.length));
  }

  function replace(some: readonly Match[]): Story | null {
    const edit = attempt(
      story,
      // A step of its own, or Undo would take what was typed right before it too.
      (run) => change(run, true),
      (now) => replaceMatches(now, some, asked.to),
    );
    if (!edit.ok) {
      say("The text has changed, so nothing was replaced.");
      return null;
    }
    countUse("text.replace");
    return edit.story;
  }

  function replaceOne(match: Match) {
    setAsking(null);
    const after = replace([match]);
    if (!after) return;
    const rest = findMatches(after, wanted);
    const to =
      rest.length === 0 ? null : placeAfter(rest, match, match.from + asked.to.length, matches);
    say(
      to === null
        ? "Replaced. Nothing more is found."
        : `Replaced. ${goTo(rest, to % rest.length)}`,
    );
  }

  function replaceActive() {
    const match = latest().find(isActive);
    if (!match) say(nothing ?? "Go to a match first, with Next.");
    else if (match.danger) setAsking(match);
    else replaceOne(match);
  }

  function replaceAll() {
    // The author should see first what will be replaced.
    if (problem === null && !isSettled) {
      say("Still looking. Try again in a moment.");
      return;
    }
    if (nothing !== null || chosen.length === 0) {
      say(nothing ?? "Every match is left out.");
      return;
    }
    const after = replace(chosen);
    if (!after) return;
    finding.leaveRest(chosen, after);
    finding.setAt(null);
    const others = matches.length - chosen.length;
    say(
      `${matchesWords(chosen.length)} replaced${others > 0 ? ` and ${others} left out` : ""}. One Undo takes all of it back.`,
    );
  }

  function goToWords(match: Match) {
    const { field: kind, id: thing } = match.place;
    onLeave();
    if (kind === "notes") props.onInspectIdea(thing);
    else if (isOnPage(thing, kind)) selectWords(match);
    else props.onOpen(thing);
  }

  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the keys are those of what is in it */}
      <section
        id={id}
        aria-label="Find and Replace"
        data-part="panel"
        className={styles.panel}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          event.preventDefault();
          onClose();
        }}
      >
        <header>
          <h2>Find and Replace</h2>
          <Tip>
            <button type="button" aria-label="Close Find and Replace" onClick={onClose}>
              ×
            </button>
          </Tip>
        </header>
        <form
          className={styles.top}
          onSubmit={(event) => {
            event.preventDefault();
            step(1);
          }}
        >
          <label>
            Find
            <input
              ref={field}
              type="text"
              autoComplete="off"
              value={asked.words}
              onChange={({ target }) => ask({ words: target.value })}
            />
          </label>
          <label>
            Replace with
            <input
              type="text"
              autoComplete="off"
              value={asked.to}
              onChange={({ target }) => ask({ to: target.value })}
            />
          </label>
          <div className={styles.buttons}>
            <button type="button" aria-disabled={nothing !== null} onClick={() => step(-1)}>
              Previous
            </button>
            <button type="submit" aria-disabled={nothing !== null}>
              Next
            </button>
            <button type="button" aria-disabled={active === null} onClick={replaceActive}>
              Replace
            </button>
            <button
              type="button"
              aria-disabled={nothing !== null || !isSettled || chosen.length === 0}
              onClick={replaceAll}
            >
              Replace all ({chosen.length.toLocaleString("en")})
            </button>
          </div>
          <output className={styles.said}>{said}</output>
        </form>
        <div ref={results} className={styles.rest}>
          <fieldset>
            <legend>Where</legend>
            {places.map(({ kind, name, why }) => (
              <label key={kind}>
                <input
                  type="radio"
                  name={`${own}-where`}
                  checked={asked.where === kind}
                  disabled={why !== null}
                  onChange={() => ask({ where: kind })}
                />
                <span>
                  {name}
                  {why !== null && <small> · {why}</small>}
                </span>
              </label>
            ))}
            <label>
              <input
                type="checkbox"
                checked={asked.hasUnplaced}
                disabled={asked.where !== "book"}
                onChange={({ target }) => ask({ hasUnplaced: target.checked })}
              />
              <span>With the unplaced scenes, for the whole book</span>
            </label>
          </fieldset>
          <fieldset>
            <legend>Texts</legend>
            {FIELDS.map(([kind, name]) => (
              <label key={kind}>
                <input
                  type="checkbox"
                  checked={asked.fields.includes(kind)}
                  onChange={({ target }) =>
                    ask({
                      fields: [
                        ...asked.fields.filter((each) => each !== kind),
                        ...(target.checked ? [kind] : []),
                      ],
                    })
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Options</legend>
            <label>
              <input
                type="checkbox"
                checked={asked.isCaseMatched}
                onChange={({ target }) => ask({ isCaseMatched: target.checked })}
              />
              Match case
            </label>
            <label>
              <input
                type="checkbox"
                checked={asked.isWholeWords}
                onChange={({ target }) => ask({ isWholeWords: target.checked })}
              />
              Whole words
            </label>
          </fieldset>
          <output className={styles.found}>{found}</output>
          {matches.length > 0 && (
            <ol aria-label="Matches">
              {matches.slice(0, shown).map((match, i) => (
                <Row
                  key={keyOfMatch(match)}
                  id={`${own}-${i}`}
                  number={i + 1}
                  match={match}
                  name={namesOf(match)}
                  why={match.danger && dangerWords(story, match.danger)}
                  isActive={match === active}
                  isIn={!finding.isLeftOut(match)}
                  onShow={() => say(goTo(matches, i))}
                  onIn={(isIn) => finding.leaveOut(match, !isIn)}
                >
                  <button type="button" onClick={() => goToWords(match)}>
                    {match.place.field === "notes"
                      ? "Open this note"
                      : isOnPage(match.place.id, match.place.field)
                        ? "Go to these words"
                        : "Open this scene"}
                  </button>
                </Row>
              ))}
            </ol>
          )}
          {matches.length > shown && (
            <button type="button" onClick={() => setLimit(shown + PAGE)}>
              Show more of the {matches.length.toLocaleString("en")} matches
            </button>
          )}
        </div>
      </section>
      {asking?.danger && (
        <Dialog
          title={`Replace “${asking.words}” here?`}
          onClose={() => setAsking(null)}
          buttons={
            <>
              <button type="button" onClick={() => setAsking(null)}>
                Cancel
              </button>
              <button type="button" onClick={() => replaceOne(asking)}>
                Replace
              </button>
            </>
          }
        >
          <p>
            {dangerWords(story, asking.danger)} {AFTERWARDS[asking.danger.kind]}
          </p>
        </Dialog>
      )}
    </>
  );
}

const NO_SCENE = "click a scene first";

const AFTERWARDS: Readonly<Record<Danger["kind"], string>> = {
  crosses: "The note stays, and the new words belong to its passage.",
  empties: "The note stays, but its passage is gone then. It can be attached to other words.",
  elsewhere: "It is one note, so it changes there too.",
};

interface RowProps {
  readonly id: string;
  /** Its place among all matches, from 1. */
  readonly number: number;
  readonly match: Match;
  readonly name: string;
  /** Why "Replace all" leaves it out, whatever the author wants. */
  readonly why: string | null;
  readonly isActive: boolean;
  readonly isIn: boolean;
  readonly onShow: () => void;
  readonly onIn: (isIn: boolean) => void;
  /** What can be done once the author is there. */
  readonly children: ReactNode;
}

function Row({ id, number, match, name, why, isActive, isIn, ...props }: RowProps) {
  return (
    <li data-active={isActive}>
      <input
        type="checkbox"
        aria-label={`Include match ${number}`}
        aria-describedby={`${id}-words${why === null ? "" : ` ${id}-why`}`}
        checked={isIn}
        disabled={why !== null}
        onChange={({ target }) => props.onIn(target.checked)}
      />
      <div>
        <button
          type="button"
          id={`${id}-words`}
          aria-current={isActive ? "true" : undefined}
          aria-describedby={why === null ? undefined : `${id}-why`}
          onClick={props.onShow}
        >
          <small>{name}</small>{" "}
          <span>
            {match.before}
            <mark>{match.words}</mark>
            {match.after}
          </span>
        </button>
        {why !== null && <small id={`${id}-why`}>{why} Replace it on its own.</small>}
        {isActive && props.children}
      </div>
    </li>
  );
}

const matchesWords = (number: number) =>
  number === 1 ? "1 match" : `${number.toLocaleString("en")} matches`;

/**
 * The first match from a letter on in the text of another match, or else in the texts after it.
 * After the last one that is one too many. `before` are the matches from when that one was there.
 */
function placeAfter(
  all: readonly Match[],
  { place }: Match,
  from: number,
  before: readonly Match[] = [],
): number {
  const next = all.findIndex((each) => each.place.key === place.key && each.from >= from);
  if (next >= 0) return next;
  const last = all.findLastIndex((each) => each.place.key === place.key);
  if (last >= 0) return last + 1;
  // Nothing is left in that text, so its place in the story is known from before.
  const end = before.findLastIndex((each) => each.place.key === place.key);
  const later = new Set(before.slice(end + 1).map((each) => each.place.key));
  const after = all.findIndex((each) => later.has(each.place.key));
  return after < 0 ? all.length : after;
}

/** Gives what a match is in: "Ash · Précis", or "Note on “Ash”". */
function placeNames(story: Story): (match: Match) => string {
  const titles = distinctTitles(storyOrder(story), scenePlaces(story));
  return ({ place }) =>
    place.field === "notes"
      ? `Note on ${thingWords(story, place.on)}`
      : `${titles.get(place.id) ?? ""} · ${FIELD_NAMES[place.field]}`;
}

function thingWords(story: Story, { kind, id }: Belonging): string {
  if (kind === "book") return "the whole book";
  if (kind === "scene") {
    const scene = story.scenes.find((each) => each.id === id);
    return `“${scene ? sceneTitle(scene) : ""}”`;
  }
  const chapter = allChapters(story).find((each) => each.id === id);
  return `the ${divisionOf(story).one} “${chapter ? chapterTitle(chapter, story) : ""}”`;
}

function dangerWords(story: Story, danger: Danger): string {
  if (danger.kind === "elsewhere") {
    return `This note is also on ${listed(danger.links.map((link) => thingWords(story, link)))}, which isn’t searched.`;
  }
  const passages = danger.passages.map((id) => {
    const idea = ideaOfPassage(story.ideas, id);
    return `“${idea?.passages.find((each) => each.id === id)?.words ?? ""}”`;
  });
  const notes = `the ${passages.length === 1 ? "note" : "notes"} on ${listed(passages)}`;
  return danger.kind === "crosses"
    ? `These words are only partly in the passage of ${notes}.`
    : `These are all the words that ${notes} ${passages.length === 1 ? "has" : "have"}.`;
}
