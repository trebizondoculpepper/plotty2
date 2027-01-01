/**
 * The longest form of some words that fits: all of them, or as much of their start and their end as
 * there is room for, with "…" between.
 */
export function shortened(words: string, fits: (words: string) => boolean): string {
  if (fits(words)) return words;
  const letters = Array.from(new Intl.Segmenter().segment(words), ({ segment }) => segment);
  const withLetters = (many: number) => {
    const end = Math.floor(many / 2);
    const start = letters.slice(0, many - end).join("");
    return `${start.trimEnd()}…${letters
      .slice(letters.length - end)
      .join("")
      .trimStart()}`;
  };
  let [fitting, tooMany] = [0, letters.length];
  while (tooMany - fitting > 1) {
    const middle = Math.floor((fitting + tooMany) / 2);
    if (fits(withLetters(middle))) fitting = middle;
    else tooMany = middle;
  }
  return withLetters(fitting);
}
