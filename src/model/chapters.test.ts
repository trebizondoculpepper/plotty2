import { expect, test } from "vite-plus/test";
import {
  chapterContents,
  deleteChapter,
  isChapterShown,
  moveChapter,
  type ChapterSpot,
} from "./chapters.ts";
import { storyOrder } from "./sceneOrder.ts";
import { newStory, type Scene, type Story } from "./story.ts";

function scene(id: string, chapter: string | null, words: Partial<Scene> = {}): Scene {
  return {
    id,
    chapter,
    title: id,
    prompt: "",
    precis: "",
    text: "",
    notes: "",
    tags: [],
    ...words,
  };
}

const link = (tag: string) => ({ tag, intensity: 0, role: "" });
const blank = newStory();
const tag = {
  otherNames: [],
  type: blank.tagTypes[0].id,
  color: "#aa0000" as const,
  icon: "",
  description: "",
  notes: "",
};
const story: Story = {
  ...blank,
  chapters: ["one", "two", "three"].map((id) => ({ id, title: id, notes: "" })),
  scenes: [
    scene("a", "one", {
      precis: "<p>Two words</p>",
      text: "<p>And three more</p>",
      notes: "<p>Why?</p>",
      tags: [link("mara"), link("fog"), link("sea")],
    }),
    scene("b", "one", { notes: "<p></p>" }),
    scene("c", "two", { tags: [link("mara")] }),
    scene("x", null, { tags: [link("fog")] }),
  ],
  tags: ["mara", "fog", "sea"].map((id) => ({ ...tag, id, name: `The ${id}` })),
};
const order = (now: Story) => storyOrder(now).map(({ id }) => id);

test.each<[string, ChapterSpot, string]>([
  ["two", { before: "one" }, "two one three"],
  ["one", { after: "two" }, "two one three"],
  ["one", { after: "three" }, "two three one"],
  ["three", { before: "two" }, "one three two"],
])("%s moves to %o", (id, spot, chapters) => {
  const edit = moveChapter(story, id, spot);
  expect(edit.ok && edit.story.chapters.map((chapter) => chapter.id).join(" ")).toBe(chapters);
});

test("the scenes of a chapter move with it", () => {
  const edit = moveChapter(story, "two", { before: "one" });
  expect(edit.ok && order(edit.story)).toEqual(["c", "a", "b", "x"]);
});

test.each<[string, ChapterSpot]>([
  ["one", { before: "one" }],
  ["one", { before: "two" }],
  ["two", { after: "one" }],
])("%s stays when it moves to %o", (id, spot) => {
  const edit = moveChapter(story, id, spot);
  expect(edit.ok && edit.story).toBe(story);
});

test("a chapter that is gone can't move, be passed or be deleted", () => {
  const missing = { ok: false, problem: "missing" };
  expect(moveChapter(story, "gone", { before: "one" })).toEqual(missing);
  expect(moveChapter(story, "one", { after: "gone" })).toEqual(missing);
  expect(deleteChapter(story, "gone")).toEqual(missing);
});

test("a deleted chapter takes its scenes, and leaves the unplaced ones", () => {
  const edit = deleteChapter(story, "one");
  if (!edit.ok) throw new Error(edit.problem);
  expect(edit.story.chapters.map(({ id }) => id)).toEqual(["two", "three"]);
  expect(order(edit.story)).toEqual(["c", "x"]);
  expect(edit.story.tags).toBe(story.tags);
});

test("the last chapter can't be deleted", () => {
  expect(deleteChapter(blank, blank.chapters[0].id)).toEqual({ ok: false, problem: "last" });
});

test("what goes with a chapter is counted", () => {
  const [one, , three] = story.chapters;
  // Fog is only in an unplaced scene besides this one, and the empty paragraph is no note.
  expect(chapterContents(story, one)).toEqual({
    scenes: 2,
    words: 5,
    notes: 1,
    passageNotes: 0,
    sharedTags: ["The mara"],
  });
  expect(chapterContents(story, { ...three, notes: "<p>Later</p>" })).toEqual({
    scenes: 0,
    words: 0,
    notes: 1,
    passageNotes: 0,
    sharedTags: [],
  });
});

test("unplaced scenes show whichever chapters are chosen", () => {
  expect(isChapterShown([], "one")).toBe(true);
  expect(isChapterShown(["two"], "one")).toBe(false);
  expect(isChapterShown(["two"], "two")).toBe(true);
  expect(isChapterShown(["two"], null)).toBe(true);
});
