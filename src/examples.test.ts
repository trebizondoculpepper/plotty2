// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { CINDERELLA } from "./examples.ts";
import { firstSymbol } from "./model/tags.ts";
import { readStory } from "./storage/readStory.ts";
import { writeStory } from "./storage/writeStory.ts";
import { brokenContracts } from "./testing/contracts.ts";

const files = import.meta.glob<string>("../examples/*.story.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});

test("the example is a story file without a mistake, and can be saved", () => {
  for (const file of Object.values(files)) {
    expect(readStory(file)).toMatchObject({ ok: true, mistakes: [] });
  }
  const story = CINDERELLA.read();
  expect(brokenContracts(story)).toEqual([]);
  expect(readStory(writeStory(story))).toEqual({ ok: true, story, mistakes: [] });
  expect(CINDERELLA.icon).toBe(firstSymbol(CINDERELLA.icon));
});

test("Cinderella has three chapters, and tags that are used in its scenes", () => {
  const { title, chapters, scenes, tags } = CINDERELLA.read();
  expect(title).toBe("Cinderella");
  expect(
    [...chapters.map(({ id }) => id), null].map(
      (chapter) => scenes.filter((scene) => scene.chapter === chapter).length,
    ),
  ).toEqual([11, 17, 13, 3]);
  expect(chapters.map((chapter) => chapter.title)).toEqual(["Household", "The Ball", "Aftermath"]);
  const used = new Set(scenes.flatMap((scene) => scene.tags.map(({ tag }) => tag)));
  expect(tags).toHaveLength(12);
  expect(tags.filter(({ id }) => !used.has(id))).toEqual([]);
});

test("each reading is a story of its own", () => {
  const [one, two] = [CINDERELLA.read(), CINDERELLA.read()];
  expect(one).toEqual(two);
  expect(one.scenes[0]).not.toBe(two.scenes[0]);
});
