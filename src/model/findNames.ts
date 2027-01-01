import { cleanName } from "./names.ts";
import type { Tag } from "./story.ts";
import { isOfStory } from "./tagTypes.ts";

/** Words that are a name or another name of a tag. */
export interface FoundName {
  readonly from: number;
  readonly to: number;
  /** The tags that have the name. More than one leaves it to the author to choose. */
  readonly tags: readonly string[];
}

export interface Suggestion {
  /** The name or other name that the typed letters begin. */
  readonly name: string;
  readonly tag: string;
}

export interface NameFinder {
  /** The names in a line of text. Where several could be, the longest is. */
  readonly find: (text: string) => readonly FoundName[];
  /** Whether some words are the beginning of a name that is longer. */
  readonly canGrow: (words: string) => boolean;
  /** The names that the end of a text begins, and where it does so. */
  readonly suggest: (
    before: string,
  ) => { readonly from: number; readonly options: readonly Suggestion[] } | null;
}

/** So many letters have to be typed before names are suggested. */
const ENOUGH = 2;
const MOST = 8;

const PART_OF_WORD = String.raw`[\p{L}\p{M}\p{N}_]`;
const QUOTES = "['‘’]";
/** A space inside a name. The next line is another text. */
const SPACE = String.raw`[^\S\n]+`;

/**
 * Finds the names of tags, as whole words, whatever their capitals and quotation marks. Those of
 * Utility are left out: "star" and "keep" are ordinary words, and would mark the scene.
 */
export function nameFinder(
  tags: readonly Pick<Tag, "id" | "name" | "otherNames" | "type">[],
): NameFinder {
  const ofStory = tags.filter(({ type }) => isOfStory(type));
  const names = ofStory.flatMap(({ id, name, otherNames }) =>
    [name, ...otherNames]
      .map(cleanName)
      .filter((each) => each !== "")
      .map((each) => ({ name: each, folded: fold(each), tag: id })),
  );
  const owners = new Map<string, string[]>();
  for (const { folded, tag } of names) {
    const all = owners.get(folded) ?? [];
    if (!all.includes(tag)) owners.set(folded, [...all, tag]);
  }
  // An accented letter can be written in two ways, of different lengths.
  const forms = new Set(
    names.flatMap(({ name }) => [pattern(name.normalize("NFC")), pattern(name.normalize("NFD"))]),
  );
  const longestFirst = [...forms].sort((a, b) => b.length - a.length).join("|");
  const search = new RegExp(`(?<!${PART_OF_WORD})(?:${longestFirst})(?!${PART_OF_WORD})`, "giu");

  const canGrow = (words: string) => {
    const typed = fold(words);
    return names.some(({ folded }) => folded.length > typed.length && folded.startsWith(typed));
  };

  return {
    canGrow,
    find: (text) =>
      forms.size === 0
        ? []
        : [...text.matchAll(search)].flatMap(({ 0: words, index }) => {
            const found = owners.get(fold(words));
            return found ? [{ from: index, to: index + words.length, tags: found }] : [];
          }),
    suggest(before) {
      const longest = Math.max(0, ...names.map(({ name }) => name.length));
      const starts = [...before.matchAll(WORD_STARTS)].map(({ index }) => index);
      const from = starts.find(
        (start) =>
          before.length - start >= ENOUGH &&
          // An accent can take a place of its own, so the text can be a little longer.
          before.length - start <= longest * 2 &&
          canGrow(before.slice(start)),
      );
      if (from === undefined) return null;
      const typed = fold(before.slice(from));
      const options = names
        .filter(({ folded }) => folded.length > typed.length && folded.startsWith(typed))
        .sort((a, b) => a.folded.localeCompare(b.folded))
        .slice(0, MOST)
        .map(({ name, tag }) => ({ name, tag }));
      return { from, options };
    },
  };
}

const WORD_STARTS = new RegExp(String.raw`(?<!${PART_OF_WORD})\S`, "gu");

/** A name that goes on from the letters that are typed. Capitals that the author typed stay. */
export function completed(typed: string, name: string): string {
  const own = typed.normalize("NFC");
  return name
    .normalize("NFC")
    .replace(/./g, (letter, i: number) => (own[i] === letter.toUpperCase() ? own[i] : letter));
}

function fold(words: string): string {
  return words.normalize("NFC").toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
}

function pattern(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word.replace(/[\\^$.*+?()[\]{}|/]/g, String.raw`\$&`).replace(/['‘’]/g, QUOTES))
    .join(SPACE);
}
