/** "1 scene", "2 scenes". */
export function count(number: number, thing: string): string {
  return `${number.toLocaleString("en")} ${thing}${number === 1 ? "" : "s"}`;
}

/** "a", "a and b", "a, b and c". */
export function listed(words: readonly string[]): string {
  return new Intl.ListFormat("en-GB").format(words);
}

/** What a search among tags found: "1 of 3 tags matches." */
export function matchWords(found: number, all: number): string {
  return `${found} of ${count(all, "tag")} ${found === 1 ? "matches" : "match"}.`;
}
