import { storyTitle } from "../model/titles.ts";
import type { Book } from "../state/shelf.ts";
import { whenWords } from "../ui/words.ts";

export interface BookWords {
  readonly title: string;
  /** When it changed last, and which one it is of those that are the same up to here. */
  readonly changed: string;
  readonly status: string;
  /** Both tell it from every other one, for who hears or says it. */
  readonly name: string;
}

/** What is said of each book. Titles can be the same, and then the time tells them apart. */
export function wordsOfBooks(books: readonly Book[], now = new Date()): readonly BookWords[] {
  const all = books.map((book) => ({
    title: storyTitle(book),
    changed: `Changed ${whenWords(book.changedAt, now)}`,
    status: statusOf(book, now),
  }));
  const isSame = (one: (typeof all)[number], other: (typeof all)[number]) =>
    // Nobody hears the difference between big and small letters.
    one.title.toLowerCase() === other.title.toLowerCase() && one.changed === other.changed;
  return all.map((one, i) => {
    const same = all.filter((other) => isSame(one, other));
    const number = all.slice(0, i + 1).filter((other) => isSame(one, other)).length;
    const changed = same.length > 1 ? `${one.changed}, no. ${number}` : one.changed;
    return { ...one, changed, name: `${one.title}, c${changed.slice(1)}` };
  });
}

function statusOf({ saved, isOnlyHere }: Book, now: Date): string {
  if (isOnlyHere) return "Only in this page";
  if (!saved) return "Draft";
  return saved.isNow ? "Saved" : `Changed since you saved it ${whenWords(saved.at, now)}`;
}
