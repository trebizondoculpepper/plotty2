import { expect, test } from "vite-plus/test";
import { fileNameFor, titleFrom } from "./fileNames.ts";

test.each([
  ["A/B: the _end_", "AB the _end_.story.ts"],
  ["", "untitled.story.ts"],
  [" ??? ", "untitled.story.ts"],
  ["Two\n lines \t here", "Two lines here.story.ts"],
  ["A\u0000B\u202eC", "ABC.story.ts"],
  ["Café 👠", "Café 👠.story.ts"],
  ["👠".repeat(300), `${"👠".repeat(50)}.story.ts`],
  ["👩‍👧", "👩‍👧.story.ts"],
])("the title %j gives the name %j", (title, name) => {
  expect(fileNameFor(title)).toBe(name);
});

test.each([
  ["Cinder.story.ts", "Cinder"],
  ["Cinder (1).story.ts", "Cinder (1)"],
  ["Cinder.STORY.TS", "Cinder"],
  ["Act 1.5.ts", "Act 1.5"],
  ["Cinder", "Cinder"],
  [".ts", ""],
])("the file %j gives the title %j", (name, title) => {
  expect(titleFrom(name)).toBe(title);
});
