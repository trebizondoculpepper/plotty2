import { APART, type Side, type Spot } from "../model/ideaBoard.ts";
import type { Idea } from "../model/story.ts";
import { ideaWords } from "../model/titles.ts";

const LONGEST = 80;

/** Where a card goes, seen from another one. */
export type Place = Side | "before" | "after";

export const PLACE_WORDS: Readonly<Record<Place, string>> = {
  right: "Right of",
  left: "Left of",
  above: "Above",
  below: "Below",
  before: "Before",
  after: "After",
};

/** What tells ideas with the same words apart: ", 2 of 2", or nothing where the words are enough. */
export function ideaNumbers(ideas: readonly Idea[]): ReadonlyMap<string, string> {
  return new Map(
    counted(ideas.map(ideaWords)).map(({ own, all }, i) => [
      ideas[i].id,
      all > 1 ? `, ${own} of ${all}` : "",
    ]),
  );
}

/** What to call each idea in a message, a list or the name of a button. */
export function ideaNames(ideas: readonly Idea[]): ReadonlyMap<string, string> {
  const numbers = ideaNumbers(ideas);
  return new Map(ideas.map((idea) => [idea.id, `${brief(idea)}${numbers.get(idea.id)}`]));
}

/**
 * What to call each of them where one is chosen from a list. Those that begin alike also have what
 * comes next, "Fog… At the harbour", and a number where that is the same too.
 */
export function distinctIdeaNames(ideas: readonly Idea[]): ReadonlyMap<string, string> {
  const names = ideaNames(ideas);
  const longer = counted(ideas.map(({ id }) => names.get(id) ?? "")).map(({ word, all }, i) => {
    if (all === 1) return word;
    const words = ideaWords(ideas[i]).trim();
    const next = words.slice(firstLine(words).length).trim().replaceAll(/\s+/g, " ");
    return `${word} ${next.length > LONGEST ? `${next.slice(0, LONGEST).trimEnd()}…` : next}`;
  });
  const unique = numbered(longer);
  return new Map(ideas.map(({ id }, i) => [id, unique[i]]));
}

/** What the first line of an idea leaves out, or all of it when that line is too long to show. */
export function notesOf(words: string): string {
  const [line] = words.trim().split("\n");
  return line.length > LONGEST ? words.trim() : words.trim().slice(line.length).trim();
}

/** Numbers what is there several times, also where another reads like that with its number. */
export function numbered(words: readonly string[]): readonly string[] {
  if (new Set(words).size === words.length) return words;
  return numbered(
    counted(words).map(({ word, own, all }) => (all > 1 ? `${word}, ${own} of ${all}` : word)),
  );
}

/** Each word with how many are the same, and which of those it is. */
function counted(words: readonly string[]) {
  return words.map((word, i) => ({
    word,
    all: words.filter((each) => each === word).length,
    own: words.slice(0, i + 1).filter((each) => each === word).length,
  }));
}

/** The first line, so that a message stays short. */
function brief(idea: Idea): string {
  const words = ideaWords(idea).trim();
  const short = firstLine(words);
  return short === words ? short : `${short}…`;
}

function firstLine(words: string): string {
  const [line] = words.split("\n");
  return line.length > LONGEST ? line.slice(0, LONGEST).trimEnd() : line;
}

/** A card, and where it lies. */
type Card = Spot & { readonly id: string };

/** Where a card is, by the nearest other one: "right of Midnight". Alone it is nowhere. */
export function placeAmong(
  id: string,
  cards: readonly Card[],
  names: ReadonlyMap<string, string>,
): string {
  const card = cards.find((each) => each.id === id);
  if (!card) return "";
  const [nearest] = cards
    .filter((each) => each.id !== id)
    // Cards are wider than high, so that a step across is longer than one down.
    .map((each) => ({
      id: each.id,
      across: (card.x - each.x) / APART.x,
      down: (card.y - each.y) / APART.y,
    }))
    .toSorted((a, b) => Math.hypot(a.across, a.down) - Math.hypot(b.across, b.down));
  if (!nearest) return "";
  const { across, down } = nearest;
  const name = names.get(nearest.id);
  if (across === 0 && down === 0) return `on top of ${name}`;
  if (Math.abs(across) >= Math.abs(down)) return `${across > 0 ? "right" : "left"} of ${name}`;
  return `${down > 0 ? "below" : "above"} ${name}`;
}

/** Where a card is in the grid: "2 of 3, after Midnight". */
export function placeInOrder(
  id: string,
  ideas: readonly Pick<Idea, "id">[],
  names: ReadonlyMap<string, string>,
): string {
  const at = ideas.findIndex((idea) => idea.id === id);
  const before = ideas.slice(0, Math.max(0, at)).at(-1);
  return `${at + 1} of ${ideas.length}${before ? `, after ${names.get(before.id)}` : ""}`;
}
