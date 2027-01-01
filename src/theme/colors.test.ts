import { expect, test } from "vite-plus/test";
import { TAG_TYPES } from "../model/tagTypes.ts";
import { contrast, hsl, lineOn, textOn } from "./colors.ts";
import {
  colorWords,
  coverOf,
  HIGHLIGHT_COLORS,
  LABELS,
  NAMED_TEXT_COLORS,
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

test("a cover can be read, stays with its story and each of the 22 is used", () => {
  const ids = Array.from({ length: 200 }, (_, i) => `s${(i * 7919).toString(36)}`);
  const covers = ids.map(coverOf);
  expect(ids.map(coverOf)).toEqual(covers);
  for (const cover of covers) expect(contrast(cover, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  expect(new Set(covers).size).toBe(22);
});

test("a tag's line keeps a strong colour, and darkens a pale one until it shows", () => {
  expect(lineOn("#ffffff", "#7f77dd")).toBe("#7f77dd");
  for (const color of LABELS.colors.map((each) => each.color)) {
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
  for (const [{ columns, colors }, rows] of [
    [TEXT_COLORS, 5],
    [HIGHLIGHT_COLORS, 3],
  ] as const) {
    expect(columns).toBe(12);
    expect(colors).toHaveLength(rows * 12);
    expect(new Set(colors.map(({ color }) => color)).size).toBe(rows * 12);
    for (const [i, { color }] of colors.entries()) {
      if (i % 12 === 11) expect(color).toMatch(/^#(..)\1\1$/);
    }
  }
  expect(TEXT_COLORS.colors[58]).toEqual({ name: "Pink, shade 5 of 5", color: hsl(325, 68, 68) });
  expect(HIGHLIGHT_COLORS.colors[35]).toEqual({ name: "Grey, shade 3 of 3", color: "#c7c7c7" });
});

test("no two colours with a name look the same", () => {
  for (const colors of [NAMED_TEXT_COLORS, LABELS.colors]) {
    expect(new Set(colors.map(({ color }) => color)).size).toBe(colors.length);
    expect(new Set(colors.map(({ name }) => name)).size).toBe(colors.length);
  }
});

test("the 32 labels never change, since stories have their colours", () => {
  expect(LABELS.colors.map(({ name, color }) => `${name} ${color}`)).toMatchInlineSnapshot(`
    [
      "Pale red #fae0e0",
      "Pale orange #faeae0",
      "Pale yellow #faf2e0",
      "Pale lime #f8fae0",
      "Pale green #e0fae0",
      "Pale teal #e0faf4",
      "Pale blue #e0ebfa",
      "Pale violet #e7e0fa",
      "Pale purple #f4e0fa",
      "Pale pink #fae0ef",
      "Pale grey #ededed",
      "Red #f4bdbd",
      "Orange #f4d1bd",
      "Yellow #f4e4bd",
      "Lime #f0f4bd",
      "Green #bdf4bd",
      "Teal #bdf4e7",
      "Blue #bdd4f4",
      "Violet #cbbdf4",
      "Purple #e7bdf4",
      "Pink #f4bddd",
      "Grey #cfcfcf",
      "Deep red #ef9a9a",
      "Deep orange #efb99a",
      "Deep yellow #efd59a",
      "Deep lime #e8ef9a",
      "Deep green #9aef9a",
      "Deep teal #9aefd9",
      "Deep blue #9abdef",
      "Deep violet #af9aef",
      "Deep purple #d99aef",
      "Deep pink #ef9acb",
    ]
  `);
  expect(LABELS.colors).toHaveLength(32);
});

test("a title can be read on every label, and the colour of each type of tag is one", () => {
  for (const { color } of LABELS.colors) {
    expect(contrast("#000000", color)).toBeGreaterThanOrEqual(7);
  }
  const labels = LABELS.colors.map(({ color }) => color);
  expect(labels).toEqual(expect.arrayContaining(TAG_TYPES.map(({ color }) => color)));
});

test("text can be read on every tag colour, and on any other", () => {
  expect(textOn("#ffffff")).toBe("#000000");
  expect(textOn("#000000")).toBe("#ffffff");
  const greys = Array.from({ length: 256 }, (_, value) => hsl(0, 0, value / 2.55));
  for (const color of [...LABELS.colors.map((each) => each.color), ...greys]) {
    expect(contrast(textOn(color), color)).toBeGreaterThanOrEqual(4.5);
  }
});

test("a colour is said in words", () => {
  const red = LABELS.colors.find(({ name }) => name === "Red")?.color ?? "";
  expect(colorWords(red)).toBe("Coloured Red");
  expect(colorWords(null)).toBe("");
  // From an older file.
  expect(colorWords("#123456")).toBe("Coloured, without a name for it");
});
