import { expect, test } from "vite-plus/test";
import { isIn, partsOf } from "./words.ts";

test.each([
  ["Crudella’s control", "crudella's"],
  ["Crudella's control", "crudella’s"],
  ["She said “no” twice", '"no"'],
  ['She said "no" twice', "“no”"],
])("%s has %s, whichever quotes it is written with", (text, words) => {
  expect(isIn(text, words)).toBe(true);
});

test("what is marked keeps the quotes of the text", () => {
  expect(partsOf("It is Crudella’s now", "crudella's")).toEqual(["It is ", "Crudella’s", " now"]);
});

test("an apostrophe isn't a quotation mark, and no sign has a meaning of its own", () => {
  expect(isIn("“no”", "'no'")).toBe(false);
  expect(isIn("Why [him]?", "[him]?")).toBe(true);
  expect(isIn("him", "[him]")).toBe(false);
});
