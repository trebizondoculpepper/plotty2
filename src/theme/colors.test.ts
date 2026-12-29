import { expect, test } from "vite-plus/test";
import { TAG_COLORS } from "../model/tags.ts";
import { contrast, hsl, lineOn, textOn } from "./colors.ts";
import {
  HIGHLIGHT_COLORS,
  NAMED_TEXT_COLORS,
  PALE_COLORS,
  STRONG_TAG_COLORS,
  TEXT_COLORS,
} from "./palettes.ts";

test.each([
  [0, 100, 50, "#ff0000"],
  [120, 100, 50, "#00ff00"],
  [240, 100, 50, "#0000ff"],
  [60, 100, 50, "#ffff00"],
  [195, 50, 50, "#409fbf"],
  [0, 0, 100, "#ffffff"],
  [0, 0, 0, "#000000"],
])("the hue %d with saturation %d and lightness %d", (hue, saturation, lightness, color) => {
  expect(hsl(hue, saturation, lightness)).toBe(color);
});

test("contrast goes from 1 to 21, whichever colour comes first", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  expect(contrast("#ffffff", "#000000")).toBeCloseTo(21);
  expect(contrast("#378add", "#378add")).toBe(1);
});

test("a tag's line keeps a strong colour, and darkens a pale one until it shows", () => {
  expect(lineOn("#ffffff", "#7f77dd")).toBe("#7f77dd");
  for (const color of [...TAG_COLORS, ...STRONG_TAG_COLORS.map((each) => each.color)]) {
    expect(contrast(lineOn("#fdfdfc", color), "#fdfdfc")).toBeGreaterThanOrEqual(3);
  }
});

test("on a dark background a tag's line is lightened instead", () => {
  expect(lineOn("#06080f", "#7f77dd")).toBe("#7f77dd");
  for (const color of ["#000000", "#000080", "#111111"] as const) {
    expect(contrast(lineOn("#06080f", color), "#06080f")).toBeGreaterThanOrEqual(3);
  }
});

test("each table has a column for every hue and one for greys, without repeats", () => {
  for (const [table, rows] of [
    [PALE_COLORS, 5],
    [TEXT_COLORS, 5],
    [HIGHLIGHT_COLORS, 3],
  ] as const) {
    expect(table.map((row) => row.length)).toEqual(Array.from({ length: rows }, () => 12));
    expect(new Set(table.flat()).size).toBe(rows * 12);
    for (const row of table) expect(row[11]).toMatch(/^#(..)\1\1$/);
  }
  expect(PALE_COLORS[0][0]).toBe(hsl(0, 72, 93));
  expect(TEXT_COLORS[4][10]).toBe(hsl(325, 68, 68));
  expect(HIGHLIGHT_COLORS[2][11]).toBe("#c7c7c7");
});

test("no two colours with a name look the same", () => {
  for (const colors of [NAMED_TEXT_COLORS, STRONG_TAG_COLORS]) {
    expect(new Set(colors.map(({ color }) => color)).size).toBe(8);
    expect(new Set(colors.map(({ name }) => name)).size).toBe(8);
  }
});

test("text can be read on every tag colour, and on any other", () => {
  expect(textOn("#ffffff")).toBe("#000000");
  expect(textOn("#000000")).toBe("#ffffff");
  const greys = Array.from({ length: 256 }, (_, value) => hsl(0, 0, value / 2.55));
  for (const color of [...TAG_COLORS, ...STRONG_TAG_COLORS.map((each) => each.color), ...greys]) {
    expect(contrast(textOn(color), color)).toBeGreaterThanOrEqual(4.5);
  }
});
