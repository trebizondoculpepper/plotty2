import type { Earlier } from "../state/shelf.ts";
import { whenWords } from "../ui/words.ts";

const FROM: Readonly<Record<Earlier["kind"], string>> = {
  saved: "Saved by you",
  kept: "Kept while you wrote",
  before: "Kept before another version took its place",
};

/** What is said of each state: how it came to be and when. No two have the same words. */
export function wordsOfVersions(all: readonly Earlier[], now = new Date()): readonly string[] {
  const words = all.map(({ kind, at }) => `${FROM[kind]}, ${whenWords(at, now)}`);
  return words.map((each, i) => {
    const same = words.filter((other) => other === each).length;
    const number = words.slice(0, i + 1).filter((other) => other === each).length;
    return same > 1 ? `${each}, no. ${number}` : each;
  });
}
