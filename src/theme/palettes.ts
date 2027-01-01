import type { Color } from "../model/story.ts";
import { hsl } from "./colors.ts";

/*
 * The colours that an author can choose from. They are saved in the story as they are here,
 * whichever skin is on, and have no meaning of their own.
 */

export interface NamedColor {
  readonly name: string;
  readonly color: Color;
}

/** Colours in rows, with a column for each hue and one for greys. */
export interface Table {
  readonly columns: number;
  readonly colors: readonly NamedColor[];
}

type Hue = readonly [name: string, hue: number];

const HUES: readonly Hue[] = [
  ["Red", 0],
  ["Orange", 22],
  ["Yellow", 42],
  ["Lime", 65],
  ["Green", 120],
  ["Teal", 165],
  ["Light blue", 195],
  ["Blue", 215],
  ["Violet", 255],
  ["Purple", 285],
  ["Pink", 325],
];

/** The colours are called "Pink, shade 2 of 5", for a screen reader and for the pointer. */
function table(
  saturation: number,
  rows: readonly (readonly [color: number, grey: number])[],
): Table {
  return {
    columns: HUES.length + 1,
    colors: rows.flatMap(([lightness, grey], row) =>
      [
        ...HUES.map(([name, hue]) => ({ name, color: hsl(hue, saturation, lightness) })),
        { name: "Grey", color: hsl(0, 0, grey) },
      ].map(({ name, color }) => ({ name: `${name}, shade ${row + 1} of ${rows.length}`, color })),
    ),
  };
}

const LABEL_HUES = HUES.filter(([name]) => name !== "Light blue");
const labels = (shade: string, lightness: number) =>
  LABEL_HUES.map(([hue, degrees]) => ({
    name: shade === "" ? hue : `${shade} ${hue.toLowerCase()}`,
    color: hsl(degrees, 72, lightness),
  }));

/**
 * The 32 labels for scenes, chapters, ideas and tags. All are light enough for a title in black, so
 * that a label looks the same on each. A story has the colours and not the names, so neither changes.
 */
export const LABELS: Table = {
  columns: LABEL_HUES.length + 1,
  colors: [
    ...labels("Pale", 93),
    { name: "Pale grey", color: hsl(0, 0, 93) },
    ...labels("", 85),
    { name: "Grey", color: hsl(0, 0, 81) },
    ...labels("Deep", 77),
  ],
};

/** The covers in My Stories. They are dark enough for a title in white. */
const COVERS: readonly Color[] = [22, 29].flatMap((lightness) =>
  HUES.map(([, hue]) => hsl(hue, 58, lightness)),
);

/** Always the same one for a story, whatever its title is. It comes from the id alone. */
export function coverOf(id: string): Color {
  let sum = 0x811c9dc5;
  for (const sign of id) sum = Math.imul(sum ^ (sign.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  return COVERS[((sum ^ (sum >>> 15)) >>> 0) % COVERS.length];
}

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

/** Says a colour that the author gave something, or nothing where there is none: "Coloured Red". */
export function colorWords(color: string | null): string {
  if (color === null) return "";
  const label = LABELS.colors.find((each) => each.color === color);
  return label ? `Coloured ${label.name}` : "Coloured, without a name for it";
}

/** The name of a colour among the labels. A colour from an older file has none. */
export function nameOfLabel(color: string): string {
  return LABELS.colors.find((each) => each.color === color)?.name ?? "another one";
}
