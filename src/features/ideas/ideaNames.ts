import { APART, type Side, type Spot } from "../../model/ideaBoard.ts";
import type { Idea } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";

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
  const words = ideas.map(ideaWords);
  return new Map(
    ideas.map(({ id }, i) => {
      const all = words.filter((each) => each === words[i]).length;
      const own = words.slice(0, i + 1).filter((each) => each === words[i]).length;
      return [id, all > 1 ? `, ${own} of ${all}` : ""];
    }),
  );
}

/** What to call each idea in a message, a list or the name of a button. */
export function ideaNames(ideas: readonly Idea[]): ReadonlyMap<string, string> {
  const numbers = ideaNumbers(ideas);
  return new Map(ideas.map((idea) => [idea.id, `${brief(idea)}${numbers.get(idea.id)}`]));
}

/** The first line, so that a message stays short. */
function brief(idea: Idea): string {
  const words = ideaWords(idea).trim();
  const [line] = words.split("\n");
  const short = line.length > LONGEST ? line.slice(0, LONGEST).trimEnd() : line;
  return short === words ? short : `${short}…`;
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
