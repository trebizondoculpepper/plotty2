import { useDeferredValue, useMemo, useState } from "react";
import {
  findMatches,
  stillLeftOut,
  type LeftOut,
  type Match,
  type ReplaceScope,
  type Wanted,
} from "../../model/replaceWords.ts";
import type { Story } from "../../model/story.ts";

export type Where = ReplaceScope["kind"];

/** What the author typed and chose. */
interface Asked extends Omit<Wanted, "scope"> {
  readonly where: Where;
  readonly hasUnplaced: boolean;
}

const FIRST: Asked = {
  words: "",
  to: "",
  isCaseMatched: false,
  isWholeWords: false,
  where: "book",
  hasUnplaced: false,
  fields: ["text"],
};

/** Tells a match from every other one in the story as it is. */
export const keyOfMatch = ({ place, from }: Match) => `${place.key} ${from}`;

/**
 * What is looked for in Text, and which matches the author left out. It stays while the view is
 * open, also when the panel closes. Nothing is searched until `isOpen`.
 */
export function useFinding(story: Story, current: string | null, isOpen: boolean) {
  const [asked, setAsked] = useState(FIRST);
  /** The match that was gone to last. It can be replaced by now. */
  const [at, setAt] = useState<Match | null>(null);
  /** For each text, as it was each time that something was left out in it. */
  const [left, setLeft] = useState<ReadonlyMap<string, readonly LeftOut[]>>(new Map());

  const scene = story.scenes.find(({ id }) => id === current) ?? null;
  const chapter = scene?.chapter ?? null;
  const { where, hasUnplaced } = asked;
  const id = where === "scene" ? scene?.id : chapter;
  // One that isn't there is nowhere, and never a larger place.
  const scope = useMemo(
    (): ReplaceScope =>
      where === "book" ? { kind: "book", hasUnplaced } : { kind: where, id: id ?? "" },
    [where, hasUnplaced, id],
  );
  const wanted = useMemo((): Wanted => ({ ...asked, scope }), [asked, scope]);
  // A long story takes a moment, in which the author can type on.
  const searched = useDeferredValue(wanted);
  const matches = useMemo(
    () => (isOpen ? findMatches(story, searched) : []),
    [isOpen, story, searched],
  );
  const out = useMemo(() => keysLeftOut(left, matches), [left, matches]);

  /** Keeps which matches of one text are left out. */
  function keep(
    now: ReadonlyMap<string, readonly LeftOut[]>,
    [{ place, text }]: readonly Match[],
    starts: readonly number[],
  ) {
    const before = (now.get(place.key) ?? []).filter((each) => each.text !== text);
    return new Map([...now, [place.key, [...before, { text, starts }]]]);
  }
  const startsOut = (own: readonly Match[]) =>
    own.filter((match) => out.has(keyOfMatch(match))).map(({ from }) => from);

  return {
    asked,
    scene,
    chapter,
    wanted,
    /** Whether the matches are those of what is asked for now. */
    isSettled: searched === wanted,
    matches,
    /** Where the author is among them, or -1. */
    index: at === null ? -1 : matches.findIndex((each) => keyOfMatch(each) === keyOfMatch(at)),
    at,
    setAt,
    ask(change: Partial<Asked>) {
      setAsked((now) => ({ ...now, ...change }));
      if (change.words === undefined) return;
      setAt(null);
      setLeft(new Map());
    },
    isLeftOut: (match: Match) => match.danger !== null || out.has(keyOfMatch(match)),
    leaveOut(match: Match, isOut: boolean) {
      const own = matches.filter(({ place }) => place.key === match.place.key);
      const others = startsOut(own).filter((from) => from !== match.from);
      setLeft((now) => keep(now, own, isOut ? [...others, match.from] : others));
    },
    /**
     * After "Replace all", what is still found is left out, or a second press would change the new
     * words. What Undo brings back is as it was.
     */
    leaveRest(replaced: readonly Match[], after: Story) {
      const keys = new Set(replaced.map(({ place }) => place.key));
      const ofText = (all: readonly Match[]) =>
        [...keys].map((key) => all.filter(({ place }) => place.key === key));
      let now = left;
      for (const own of ofText(matches)) now = keep(now, own, startsOut(own));
      for (const own of ofText(findMatches(after, wanted))) {
        if (own.length > 0) {
          now = keep(
            now,
            own,
            own.map(({ from }) => from),
          );
        }
      }
      setLeft(now);
    },
  };
}

export type Finding = ReturnType<typeof useFinding>;

function keysLeftOut(
  left: ReadonlyMap<string, readonly LeftOut[]>,
  matches: readonly Match[],
): ReadonlySet<string> {
  const byText = new Map<string, Match[]>();
  for (const match of matches) {
    if (!left.has(match.place.key)) continue;
    byText.set(match.place.key, [...(byText.get(match.place.key) ?? []), match]);
  }
  return new Set(
    [...byText].flatMap(([key, own]) => {
      const kept = left.get(key) ?? [];
      const { text } = own[0];
      const last = kept.find((each) => each.text === text) ?? kept.at(-1);
      return last ? stillLeftOut(last, text, own).map((from) => `${key} ${from}`) : [];
    }),
  );
}
