/** How wide a text is in letters of size 1. */
export type Measure = (text: string) => number;

/** Many fonts set small letters wider apart, so the smallest ones that a label has are measured. */
const SIZE = 8;

/** Measures words in a font. */
export function measureIn(font: string): Measure {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return (text) => text.length * 0.6;
  context.font = `${SIZE}px ${font}`;
  return (text) => context.measureText(text).width / SIZE;
}
