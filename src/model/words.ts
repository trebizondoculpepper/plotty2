/** A text in parts, of which every second one is what was looked for, whatever its capitals. */
export function partsOf(text: string, words: string): readonly string[] {
  const pattern = patternOf(words);
  return pattern ? text.split(pattern) : [text];
}

/** Whether the words are in the text. Without any, they are in every text. */
export function isIn(text: string, words: string): boolean {
  return patternOf(words)?.test(text) ?? true;
}

/**
 * What to look for, or null when that is nothing. Straight and curly quotes find each other, since
 * a keyboard types the first and most texts have the second.
 */
export function patternOf(words: string, flags = ""): RegExp | null {
  const wanted = literally(words.trim());
  return wanted === "" ? null : new RegExp(`(${wanted})`, `iu${flags}`);
}

/** Some words as a pattern that finds only them, with either kind of quotes. */
export function literally(words: string): string {
  return words
    .replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")
    .replace(/['‘’]/g, "['‘’]")
    .replace(/["“”]/g, '["“”]');
}
