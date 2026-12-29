import { expect, test } from "vite-plus/test";
import { readingOf } from "./reading.ts";
import { newStory, type Scene, type Story } from "./story.ts";

const scene = (id: string, chapter: string | null, words: Partial<Scene> = {}): Scene => ({
  id,
  chapter,
  title: id,
  prompt: "",
  precis: "",
  text: "",
  notes: "",
  tags: [],
  color: null,
  stamps: [],
  importance: 2,
  target: null,
  ...words,
});

const story: Story = {
  ...newStory(),
  chapters: ["one", "two", "three"].map((id) => ({ id, title: id, color: null, notes: "" })),
  scenes: [
    scene("last", "three", { text: "<p>The end.</p>" }),
    scene("told", "one", { text: "<p>She runs far.</p>", precis: "<p>A flight.</p>" }),
    scene("planned", "one", { precis: "<p>He looks for her.</p>" }),
    scene("empty", "one", { text: "<p></p>", precis: "<p><br></p>" }),
    scene("idea", "two"),
    scene("loose", null, { text: "<p>Nowhere yet.</p>" }),
  ],
};

const read = (chosen: readonly string[] = []) =>
  readingOf(story, chosen).chapters.map(({ chapter, scenes }) => [
    chapter.id,
    ...scenes.map((each) => `${each.scene.id}: ${each.words}${each.isPrecis ? " (précis)" : ""}`),
  ]);

test("the placed scenes follow each other, with a précis for one without a main text", () => {
  expect(read()).toEqual([
    ["one", "told: <p>She runs far.</p>", "planned: <p>He looks for her.</p> (précis)"],
    ["three", "last: <p>The end.</p>"],
  ]);
  expect(readingOf(story, []).words).toBe(5);
});

test("only the chosen chapters are read and counted", () => {
  expect(read(["three"])).toEqual([["three", "last: <p>The end.</p>"]]);
  expect(readingOf(story, ["three"]).words).toBe(2);
  expect(readingOf(story, ["two"])).toEqual({ chapters: [], words: 0 });
});
