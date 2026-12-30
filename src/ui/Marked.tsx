import { partsOf } from "../model/words.ts";

/** A text in which the words that were looked for are marked. */
export function Marked({ text, words }: { readonly text: string; readonly words: string }) {
  return partsOf(text, words).map((part, i) =>
    // oxlint-disable-next-line react/no-array-index-key -- the parts have nothing else, and keep nothing
    i % 2 === 1 ? <mark key={i}>{part}</mark> : part,
  );
}
