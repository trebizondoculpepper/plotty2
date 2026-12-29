import { expect, test } from "vite-plus/test";
import { smarten } from "./smartQuotes.ts";

function type(text: string): string {
  return Array.from(text).reduce((before, typed) => {
    const change = smarten(before, typed);
    return change ? before.slice(0, before.length - change.remove) + change.insert : before + typed;
  }, "");
}

test.each([
  [`"It's late..."`, "“It’s late…”"],
  [`("a") ["b"] {"c"} /"d"`, "(“a”) [“b”] {“c”} /“d”"],
  [`"'Go,' she said"`, "“‘Go,’ she said”"],
  [`he said--"no"`, "he said—“no”"],
  [`the '90s`, "the ‘90s"],
  ["a-b ---", "a-b —-"],
  ["....", "…."],
  ["1..2", "1..2"],
])("typing %s gives %s", (typed, expected) => {
  expect(type(typed)).toBe(expected);
});
