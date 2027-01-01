import { expect, test } from "vite-plus/test";
import { firstSymbol } from "./tags.ts";
import { FIRST_TAG_TYPE, TAG_TYPES, tagType } from "./tagTypes.ts";

test("there are thirteen types, and Unknown is the last and the first choice", () => {
  expect(TAG_TYPES.map(({ name }) => name)).toEqual([
    "Location",
    "Character",
    "Thing",
    "MacGuffin",
    "Scenario",
    "Premise",
    "Detail",
    "Theme",
    "Emotion",
    "Event",
    "Narrative Relationship",
    "Utility",
    "Unknown",
  ]);
  expect(TAG_TYPES.at(-1)?.id).toBe(FIRST_TAG_TYPE);
  expect(tagType("thing")).toEqual(TAG_TYPES[2]);
});

test("each says what it means, with an example, an icon and a colour that no other has", () => {
  for (const { description, example, icon } of TAG_TYPES) {
    expect(description).toMatch(/\.$/);
    expect(example).toMatch(/\.$/);
    expect(icon).toBe(firstSymbol(icon));
    expect(icon).not.toBe("");
  }
  for (const part of ["icon", "color", "description", "example"] as const) {
    expect(new Set(TAG_TYPES.map((type) => type[part])).size).toBe(TAG_TYPES.length);
  }
});
