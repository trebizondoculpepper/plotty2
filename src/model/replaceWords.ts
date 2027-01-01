import { cleanRichText } from "./cleanRichText.ts";
import { activeIdeas } from "./ideas.ts";
import { allChapters, placedIn } from "./placement.ts";
import { storyOrder } from "./sceneOrder.ts";
import {
  WHOLE_BOOK,
  type Belonging,
  type Idea,
  type RichText,
  type Story,
  type StoryEdit,
} from "./story.ts";
import { literally } from "./words.ts";

/** What can be searched and changed: the two texts of a scene, and the notes in the Jotter. */
export const REPLACE_FIELDS = ["text", "precis", "notes"] as const;
export type ReplaceField = (typeof REPLACE_FIELDS)[number];

export type ReplaceScope =
  | { readonly kind: "book"; readonly hasUnplaced: boolean }
  /** With every scene in it, also outside the book. */
  | { readonly kind: "chapter"; readonly id: string }
  | { readonly kind: "scene"; readonly id: string };

export interface Wanted {
  readonly words: string;
  readonly isCaseMatched: boolean;
  readonly isWholeWords: boolean;
  /** What is put in their place. Empty to delete them. */
  readonly to: string;
  readonly scope: ReplaceScope;
  readonly fields: readonly ReplaceField[];
}

/** One text that was searched. */
interface Place {
  /** Tells it from every other one. */
  readonly key: string;
  readonly field: ReplaceField;
  /** The id of its scene, or of the idea that the note is. */
  readonly id: string;
  /** What a note is on, which is the first of its links in the scope. A scene is on itself. */
  readonly on: Belonging;
}

export interface Match {
  readonly place: Place;
  /** The text that it is in, by which it is known whether that is still so. */
  readonly text: RichText;
  /** Where it is among the letters of the text, as `lettersOf` has them. */
  readonly from: number;
  readonly to: number;
  /** The words, and a little of the same line on both sides. */
  readonly before: string;
  readonly words: string;
  readonly after: string;
  /** Why it is only replaced on its own. */
  readonly danger: Danger | null;
}

export type Danger =
  /** Some of the words are in the passage of a note, and some aren't. */
  | { readonly kind: "crosses"; readonly passages: readonly string[] }
  /** Without them nothing is left of the passage of a note. */
  | { readonly kind: "empties"; readonly passages: readonly string[] }
  /** The note is also on something outside the scope, and changes there too. */
  | { readonly kind: "elsewhere"; readonly links: readonly Belonging[] };

/** How much of its line shows on either side of a match. */
const AROUND = 40;

const PART_OF_WORD = String.raw`[\p{L}\p{M}\p{N}_]`;

/** Every match in the scope, in the order of the story. Without words or fields there is none. */
export function findMatches(story: Story, wanted: Wanted): readonly Match[] {
  const pattern = patternFor(wanted);
  if (!pattern) return [];
  return placesIn(story, wanted).flatMap(({ place, text, elsewhere }) => {
    const { plain, passages } = lettersOf(text);
    const found = [...plain.matchAll(pattern)].map(({ 0: words, index }) => ({
      ...{ words, from: index, to: index + words.length },
    }));
    if (found.length === 0) return [];
    const emptied = wanted.to.trim() === "" ? emptiedBy(found, plain, passages) : [];
    return found.map(({ words, from, to }): Match => {
      const touched = passages.filter((each) => each.from < to && each.to > from);
      const cut = touched.filter((each) => each.from > from || each.to < to);
      const gone = touched.filter(({ id }) => emptied.includes(id));
      const ids = (some: readonly Passage[]) => [...new Set(some.map(({ id }) => id))];
      return {
        ...{ place, text, from, to, words },
        before: plain.slice(Math.max(plain.lastIndexOf("\n", from - 1) + 1, from - AROUND), from),
        after: plain.slice(to, to + AROUND).split("\n", 1)[0],
        danger:
          elsewhere.length > 0
            ? { kind: "elsewhere", links: elsewhere }
            : gone.length > 0
              ? { kind: "empties", passages: ids(gone) }
              : cut.length > 0
                ? { kind: "crosses", passages: ids(cut) }
                : null,
      };
    });
  });
}

/**
 * Puts other words in the place of some matches, all in one change. Nothing changes when one of
 * their texts isn't as it was. Everything around them stays, and so do the notes on them.
 */
export function replaceMatches(
  story: Story,
  matches: readonly Match[],
  to: string,
): StoryEdit<number, "missing" | "changed"> {
  const byPlace = new Map<string, Match[]>();
  for (const match of matches) {
    byPlace.set(match.place.key, [...(byPlace.get(match.place.key) ?? []), match]);
  }
  const texts = new Map<string, RichText>();
  for (const [key, own] of byPlace) {
    const [{ place, text }] = own;
    const now = textAt(story, place);
    if (now === undefined) return { ok: false, problem: "missing" };
    if (own.some((match) => match.text !== now)) return { ok: false, problem: "changed" };
    texts.set(
      key,
      withWords(
        text,
        own.toSorted((a, b) => a.from - b.from),
        to,
      ),
    );
  }
  const isNote = (match: Match) => match.place.field === "notes";
  const scenes = matches.every(isNote)
    ? story.scenes
    : story.scenes.map((scene) => {
        const text = texts.get(keyOf("text", scene.id)) ?? scene.text;
        const precis = texts.get(keyOf("precis", scene.id)) ?? scene.precis;
        const isSame = text === scene.text && precis === scene.precis;
        return isSame ? scene : { ...scene, text, precis };
      });
  const ideas = !matches.some(isNote)
    ? story.ideas
    : story.ideas.map((idea) => {
        const text = texts.get(keyOf("notes", idea.id)) ?? idea.text;
        return text === idea.text ? idea : { ...idea, text };
      });
  return { ok: true, story: { ...story, scenes, ideas }, thing: matches.length };
}

function patternFor({ words, isCaseMatched, isWholeWords }: Wanted): RegExp | null {
  if (words === "") return null;
  // Beside a sign, such as the last of "Who?", no word goes on.
  const edge = (isAtEdge: boolean, pattern: string) => (isWholeWords && isAtEdge ? pattern : "");
  const starts = edge(new RegExp(`^${PART_OF_WORD}`, "u").test(words), `(?<!${PART_OF_WORD})`);
  const ends = edge(new RegExp(`${PART_OF_WORD}$`, "u").test(words), `(?!${PART_OF_WORD})`);
  return new RegExp(`${starts}${literally(words)}${ends}`, isCaseMatched ? "gu" : "giu");
}

interface Searched {
  readonly place: Place;
  readonly text: RichText;
  /** What a note is on outside the scope. */
  readonly elsewhere: readonly Belonging[];
}

const keyOf = (field: ReplaceField, id: string) => `${field} ${id}`;

function textAt({ scenes, ideas }: Story, { field, id }: Place): RichText | undefined {
  if (field === "notes") return ideas.find((idea) => idea.id === id)?.text;
  return scenes.find((scene) => scene.id === id)?.[field];
}

/** The texts of the scope: for each scene its précis and its main text, and the notes after their things. */
function placesIn(story: Story, { scope, fields }: Wanted): readonly Searched[] {
  const isPlaced = placedIn(story);
  const scenes = storyOrder(story).filter((scene) => {
    if (scope.kind === "scene") return scene.id === scope.id;
    if (scope.kind === "chapter") return scene.chapter === scope.id;
    return scope.hasUnplaced || isPlaced(scene);
  });
  const chapters =
    scope.kind === "scene"
      ? []
      : (scope.kind === "book" && !scope.hasUnplaced ? story.chapters : allChapters(story)).filter(
          ({ id }) => scope.kind === "book" || id === scope.id,
        );
  const things: readonly Belonging[] = [
    ...scenes.map(({ id }): Belonging => ({ kind: "scene", id })),
    ...chapters.map(({ id }): Belonging => ({ kind: "chapter", id })),
    ...(scope.kind === "book" ? [WHOLE_BOOK] : []),
  ];
  const inScope = new Set(things.map(({ id }) => id));
  /** The notes by the first of their things, so that one that is on several is there once. */
  const notes = new Map<string, Searched[]>();
  // A resolved one is only read until it is reopened.
  const ideas = fields.includes("notes") ? activeIdeas(story) : [];
  for (const idea of ideas) {
    const on = things.find((thing) => idea.belongsTo.some(({ id }) => id === thing.id));
    if (!on) continue;
    const place: Place = { key: keyOf("notes", idea.id), field: "notes", id: idea.id, on };
    const elsewhere = linksOf(idea).filter(({ id }) => !inScope.has(id));
    notes.set(on.id, [...(notes.get(on.id) ?? []), { place, text: idea.text, elsewhere }]);
  }
  const textsOf = new Map(
    scenes.map((scene) => [
      scene.id,
      (["precis", "text"] as const)
        .filter((field) => fields.includes(field))
        .map((field): Searched => {
          const on: Belonging = { kind: "scene", id: scene.id };
          const place = { key: keyOf(field, scene.id), field, id: scene.id, on };
          return { place, text: scene[field], elsewhere: [] };
        }),
    ]),
  );
  return things.flatMap(({ id }) => [...(textsOf.get(id) ?? []), ...(notes.get(id) ?? [])]);
}

/** All that an idea is on, without repeats: its things, and the scenes with its passages. */
function linksOf({ belongsTo, passages }: Idea): readonly Belonging[] {
  const scenes = new Set(passages.map(({ scene }) => scene));
  for (const { id } of belongsTo) scenes.delete(id);
  return [...belongsTo, ...[...scenes].map((id): Belonging => ({ kind: "scene", id }))];
}

/** Words of a note in the letters of a text. Its passage can have gaps, and is several of these then. */
interface Passage {
  readonly id: string;
  readonly from: number;
  readonly to: number;
}

interface Letters {
  /** The text without its format. Where a line or a paragraph ends there is a line break. */
  readonly plain: string;
  readonly passages: readonly Passage[];
}

const SIGNS: ReadonlyMap<string, string> = new Map([
  ["&amp;", "&"],
  ["&lt;", "<"],
  ["&gt;", ">"],
]);
const PARTS = /<[^>]*>|&(?:amp|lt|gt);|[^<&]+/g;
const isBreak = (part: string) => /^<(?:br|\/?(?:p|ul|ol|li))>$/.test(part);
const openedBy = (part: string) => /^<mark data-n="([\w-]+)">$/.exec(part)?.[1];

const known = new Map<RichText, Letters>();
/** A long story has a lot of text, and each letter that is typed in the search looks at all of it. */
const MOST_KNOWN = 5000;

/** Clean text has no other "<" than those of its elements, and no line breaks of its own. */
export function lettersOf(text: RichText): Letters {
  const old = known.get(text);
  if (old) return old;
  let plain = "";
  const open: (string | null)[] = [];
  const passages: Passage[] = [];
  for (const [part] of text.matchAll(PARTS)) {
    if (isBreak(part)) plain += "\n";
    else if (part.startsWith("<mark")) open.push(openedBy(part) ?? null);
    else if (part === "</mark>") open.pop();
    else if (!part.startsWith("<")) {
      const from = plain.length;
      plain += SIGNS.get(part) ?? part;
      for (const id of open) {
        if (id === null) continue;
        const last = passages.findLastIndex((each) => each.id === id && each.to === from);
        if (last < 0) passages.push({ id, from, to: plain.length });
        else passages[last] = { ...passages[last], to: plain.length };
      }
    }
  }
  const letters = { plain, passages };
  if (known.size >= MOST_KNOWN) known.clear();
  known.set(text, letters);
  return letters;
}

interface Span {
  readonly from: number;
  readonly to: number;
}

/** The passages of which nothing but space is left once all of these are deleted. */
function emptiedBy(spans: readonly Span[], plain: string, passages: readonly Passage[]) {
  const isLeft = new Set(
    passages
      .filter(({ from, to }) => {
        let left = "";
        let at = from;
        for (const span of spans) {
          if (span.to <= at || span.from >= to) continue;
          left += plain.slice(at, Math.max(at, span.from));
          at = span.to;
        }
        return (left + plain.slice(at, Math.max(at, to))).trim() !== "";
      })
      .map(({ id }) => id),
  );
  return passages.map(({ id }) => id).filter((id) => !isLeft.has(id));
}

const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/**
 * A text with other words in some places, in their order. The new ones look like the first letter
 * of the old ones, and belong to every passage that the old ones were in.
 */
function withWords(text: RichText, spans: readonly Span[], to: string): RichText {
  const { passages } = lettersOf(text);
  const open: (string | null)[] = [];
  let html = "";
  let at = 0;
  let next = 0;
  const put = (letters: string) => {
    let rest = letters;
    while (rest !== "") {
      const span = spans[next];
      const size = span === undefined ? rest.length : (at < span.from ? span.from : span.to) - at;
      const piece = rest.slice(0, size);
      if (span === undefined || at < span.from) html += escaped(piece);
      else if (at === span.from) {
        const touched = passages
          .filter((each) => each.from < span.to && each.to > span.from && !open.includes(each.id))
          .map(({ id }) => id);
        const lacking = [...new Set(touched)].map((id) => `<mark data-n="${id}">`);
        html += lacking.join("") + escaped(to) + "</mark>".repeat(lacking.length);
      }
      at += piece.length;
      rest = rest.slice(piece.length);
      if (span !== undefined && at >= span.to) next += 1;
    }
  };
  for (const [part] of text.matchAll(PARTS)) {
    if (!part.startsWith("<")) {
      put(SIGNS.get(part) ?? part);
      continue;
    }
    if (isBreak(part)) at += 1;
    else if (part.startsWith("<mark")) open.push(openedBy(part) ?? null);
    else if (part === "</mark>") open.pop();
    html += part;
  }
  // Words that are gone can leave an element with nothing in it.
  return cleanRichText(html, { passages: (id) => id });
}

/** Matches of one text that the author left out, by where they began in the text as it was. */
export interface LeftOut {
  readonly text: RichText;
  readonly starts: readonly number[];
}

/**
 * Which matches of a text are left out now. When something else in it changed, those before and
 * after the change are the same as they were. One that is new where one was left out is left out too,
 * since nobody can tell whether it is that.
 */
export function stillLeftOut(
  { text, starts }: LeftOut,
  now: RichText,
  matches: readonly Span[],
): readonly number[] {
  if (text === now) return starts;
  const [old, new_] = [lettersOf(text).plain, lettersOf(now).plain];
  const most = Math.min(old.length, new_.length);
  let same = 0;
  while (same < most && old[same] === new_[same]) same += 1;
  let end = 0;
  while (end < most - same && old.at(-1 - end) === new_.at(-1 - end)) end += 1;
  const grown = new_.length - old.length;
  const isAmongChanged = starts.some((start) => start >= same && start < old.length - end);
  return matches
    .filter(({ from, to }) => {
      if (to <= same) return starts.includes(from);
      if (from >= new_.length - end) return starts.includes(from - grown);
      return isAmongChanged || starts.includes(from) || starts.includes(from - grown);
    })
    .map(({ from }) => from);
}
