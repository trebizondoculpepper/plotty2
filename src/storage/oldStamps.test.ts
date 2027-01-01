// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { stampsOf, stampTags } from "../model/stamps.ts";
import type { OldStamp } from "./oldStamps.ts";
import type { Story } from "../model/story.ts";
import { brokenContracts } from "../testing/contracts.ts";
import { fromFourthShape } from "./oldSteps.ts";
import { readStory } from "./readStory.ts";
import { writeStory } from "./writeStory.ts";

/** A file as the app wrote it while scenes had stamps. `scenes` are the fields of each scene. */
function old(scenes: readonly string[], tags: Readonly<Record<string, string>> = {}): string {
  const names = (kind: string, all: readonly string[]) => all.map((each) => `${kind}_${each}`);
  return [
    'const chapter_c: Chapter = { title: "One" };',
    ...Object.entries(tags).map(([id, fields]) => `const tag_${id}: Tag = { ${fields} };`),
    ...scenes.map((fields, i) => `const scene_s${i}: Scene = { title: "S${i}", ${fields} };`),
    `export const story: Story = { format: 1, title: "Old", chapters: [chapter_c], tags: [${names("tag", Object.keys(tags)).join(", ")}], scenes: [${scenes.map((_, i) => `scene_s${i}`).join(", ")}] };`,
  ].join("\n");
}

/** Reads it, and looks at what holds for every old file. */
function read(file: string): Story {
  const result = readStory(file);
  if (!result.ok) throw new Error(result.message);
  const { story, mistakes } = result;
  expect(mistakes).toEqual([]);
  expect(brokenContracts(story)).toEqual([]);
  expect(readStory(file)).toEqual(result);
  // What is written has only links, and reading that changes nothing any more.
  const text = writeStory(story);
  expect(text).not.toContain("stamps:");
  expect(readStory(text)).toEqual({ ok: true, story, mistakes: [] });
  return story;
}

const look = (story: Story) =>
  story.scenes.map((scene) => stampsOf(story, scene).map(({ tag, words }) => words || tag.stamp));
const names = ({ tags }: Story) => tags.map(({ name }) => name);

test("each stamp becomes a link, and each scene keeps its own words", () => {
  const story = read(
    old([
      'stamps: ["question", "fix", "keep", "star", "rewrite", { words: "too slow" }]',
      'stamps: [{ words: "check the date" }, "fix"]',
      'stamps: [{ words: "" }]',
      "",
    ]),
  );
  expect(look(story)).toEqual([
    ["question", "fix", "keep", "star", "rewrite", "too slow"],
    ["fix", "check the date"],
    ["words"],
    [],
  ]);
  expect(names(story)).toEqual(["Question", "Fix", "Keep", "Star", "Rewrite", "Text"]);
  const links = story.scenes.flatMap(({ tags }) => tags);
  expect(links.every(({ intensity, role }) => intensity === 1 && role === "")).toBe(true);
});

test("the tags that a story has for its stamps are used, whatever they are called", () => {
  const story = read(
    old(['stamps: ["fix"]'], {
      m: 'name: "Mend", type: "utility", stamp: "fix"',
      f: 'name: "Fix", type: "character"',
    }),
  );
  expect(names(story)).toEqual(["Mend", "Fix"]);
  expect(story.scenes[0].tags).toEqual([{ tag: "m", intensity: 1, role: "" }]);
});

test("a tag that only has the name of a stamp stays as it is, beside a new one", () => {
  const story = read(
    old(['stamps: ["fix", "star"], tags: [{ tag: tag_f, intensity: 3, role: "gives in" }]'], {
      f: 'name: "FIX", type: "character"',
      s: 'name: "Star", type: "utility"',
    }),
  );
  expect(names(story)).toEqual(["FIX", "Star", "Fix (stamp)", "Star (stamp)"]);
  expect(story.scenes[0].tags).toEqual([
    { tag: "f", intensity: 3, role: "gives in" },
    { tag: "stamp_fix", intensity: 1, role: "" },
    { tag: "stamp_star", intensity: 1, role: "" },
  ]);
  expect(stampTags(story).map(({ id }) => id)).toEqual(["s", "stamp_fix", "stamp_star"]);
});

test("a scene that had the tag and the stamp keeps what both said", () => {
  const story = read(
    old(
      [
        'stamps: [{ words: "slow" }], tags: [{ tag: tag_t, intensity: -2, role: "x", words: "dull" }]',
      ],
      { t: 'name: "Text", type: "utility", stamp: "words"' },
    ),
  );
  expect(story.scenes[0].tags).toEqual([
    { tag: "t", intensity: -2, role: "x", words: "dull; slow" },
  ]);
});

test("a story whose author removed the tags gets back only those that its scenes use", () => {
  expect(names(read(old(["", ""])))).toEqual([]);
  expect(names(read(old(["", 'stamps: ["keep"]'])))).toEqual(["Keep"]);
});

test("an id that the new tag would have can be taken", () => {
  const story = read(old(['stamps: ["fix"]'], { stamp_fix: 'name: "Mara", type: "character"' }));
  expect(story.tags.map(({ id }) => id)).toEqual(["stamp_fix", "stamp_fix2"]);
});

test("what Undo kept of a story is the same as its copy, so nothing seems to have changed", () => {
  const tags = { f: 'name: "Fix", type: "character"' };
  const [without, one, both] = [
    ["", ""],
    ['stamps: ["fix"]', ""],
    ['stamps: ["fix"]', 'stamps: ["star", { words: "slow" }]'],
  ].map((scenes) => read(old(scenes, tags)));
  const stamps: OldStamp[][] = [
    [],
    [{ kind: "fix", words: "" }],
    [
      { kind: "star", words: "" },
      { kind: "words", words: "slow" },
    ],
  ];
  const step = (first: number, second: number) => ({
    ...without,
    scenes: without.scenes.map((scene, i) => ({
      ...scene,
      tags: [],
      stamps: stamps[i === 0 ? first : second],
    })),
  });
  const steps = fromFourthShape([step(0, 0), step(1, 0), step(1, 2)]);
  expect(steps).toEqual([without, one, both]);
  // What a step didn't touch is shared, or all of it would seem to have changed.
  expect(steps[2].scenes[0]).toBe(steps[1].scenes[0]);
  expect(steps[1].scenes[1]).toBe(steps[0].scenes[1]);
  expect(steps[2].chapters).toBe(steps[0].chapters);
});
