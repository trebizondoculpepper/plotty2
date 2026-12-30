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
  angle: null,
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

test("with a tag only its scenes are read, also at zero and without a word", () => {
  const has = (intensity: number, role = "") => ({ tags: [{ tag: "gun", intensity, role }] });
  const armed: Story = {
    ...story,
    scenes: [
      scene("fired", "three", { text: "<p>Bang.</p>", ...has(5, "fired") }),
      scene("without", "one", { text: "<p>No gun here.</p>" }),
      scene("hangs", "one", { precis: "<p>On the wall.</p>", ...has(0) }),
      scene("blank", "two", has(-1)),
      scene("loose", null, { text: "<p>Nowhere yet.</p>", ...has(1) }),
    ],
  };
  const { chapters, words } = readingOf(armed, [], "gun");
  expect(
    chapters.flatMap(({ scenes }) =>
      scenes.map((each) => [each.scene.id, each.words, each.link?.intensity, each.link?.role]),
    ),
  ).toEqual([
    ["hangs", "<p>On the wall.</p>", 0, ""],
    ["blank", "", -1, ""],
    ["fired", "<p>Bang.</p>", 5, "fired"],
  ]);
  expect(words).toBe(1);
  expect(readingOf(armed, ["two"], "gun").chapters).toHaveLength(1);
  expect(readingOf(armed, [], "rose").chapters).toEqual([]);
});
