import type { Color } from "../model/story.ts";
import { hsl } from "./colors.ts";

/*
 * The colours that an author can choose from. They are saved in the story as they are here,
 * whichever skin is on, and have no meaning of their own.
 */

interface NamedColor {
  readonly name: string;
  readonly color: Color;
}

/** Rows from light to dark or dark to light, with a column for each hue and one for greys. */
export type Table = readonly (readonly Color[])[];

const HUES = [0, 22, 42, 65, 120, 165, 195, 215, 255, 285, 325];

/** What the columns are called, for a screen reader and for the pointer. */
const HUE_NAMES = [
  "Red",
  "Orange",
  "Yellow",
  "Lime",
  "Green",
  "Teal",
  "Light blue",
  "Blue",
  "Violet",
  "Purple",
  "Pink",
  "Grey",
];

/** Such as "Pink, shade 2 of 5". */
export function swatchName(column: number, row: number, { length }: Table): string {
  return `${HUE_NAMES[column]}, shade ${row + 1} of ${length}`;
}

function table(saturation: number, rows: readonly (readonly [color: number, grey: number])[]) {
  return rows.map(([lightness, grey]) => [
    ...HUES.map((hue) => hsl(hue, saturation, lightness)),
    hsl(0, 0, grey),
  ]);
}

/** For scenes, ideas and chapters. */
export const PALE_COLORS: Table = table(72, [
  [93, 97],
  [89, 93],
  [85, 89],
  [81, 85],
  [77, 81],
]);

export const TEXT_COLORS: Table = table(68, [
  [28, 10],
  [38, 28],
  [48, 45],
  [58, 62],
  [68, 78],
]);

export const HIGHLIGHT_COLORS: Table = table(92, [
  [90, 94],
  [83, 86],
  [76, 78],
]);

/** Above the table for text. Default takes the colour off. */
export const NAMED_TEXT_COLORS: readonly NamedColor[] = [
  { name: "Default", color: "#333333" },
  { name: "Red", color: "#b3261e" },
  { name: "Orange", color: "#c2570c" },
  { name: "Green", color: "#2e7d32" },
  { name: "Teal", color: "#00796b" },
  { name: "Blue", color: "#1565c0" },
  { name: "Purple", color: "#6a1b9a" },
  { name: "Grey", color: "#8a8a8a" },
];

/** Besides the six that new tags take in turn. */
export const STRONG_TAG_COLORS: readonly NamedColor[] = [
  { name: "Violet", color: "#7f77dd" },
  { name: "Coral", color: "#d85a30" },
  { name: "Teal", color: "#1d9e75" },
  { name: "Pink", color: "#d4537e" },
  { name: "Amber", color: "#ba7517" },
  { name: "Blue", color: "#378add" },
  { name: "Green", color: "#639922" },
  { name: "Gray", color: "#888780" },
];
