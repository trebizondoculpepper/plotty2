import { expect, test } from "vite-plus/test";
import {
  chapterHeading,
  deleteChapter,
  deleteChapters,
  isChapterShown,
  moveChapter,
  shownScenes,
  splitChapterAt,
  type ChapterSpot,
} from "./chapters.ts";
import { allChapters } from "./placement.ts";
import { storyOrder } from "./sceneOrder.ts";
import { done } from "../testing/done.ts";
import { newStory, type Chapter, type Scene, type Story } from "./story.ts";

function scene(id: string, chapter: string | null, words: Partial<Scene> = {}): Scene {
  return {
    id,
    chapter,
    title: id,
    prompt: "",
    precis: "",
    text: "",
    tags: [],
    color: null,
    importance: 2,
    target: null,
    angle: null,
    ...words,
  };
}

const chapter = (id: string): Chapter => ({ id, title: id, color: null });
const link = (tag: string) => ({ tag, intensity: 0, role: "" });
const blank = newStory();
const tag = {
  otherNames: [],
  type: "location" as const,
  color: "#aa0000" as const,
  icon: "",
  description: "",
  notes: "",
};
const story: Story = {
  ...blank,
  chapters: ["one", "two", "three"].map(chapter),
  scenes: [
    scene("a", "one", {
      precis: "<p>Two words</p>",
      text: "<p>And three more</p>",
      tags: [link("mara"), link("fog"), link("sea")],
    }),
    scene("b", "one"),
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

/** Two chapters in the book and two outside it, with everything that they can have. */
const both: Story = {
  ...story,
  chapters: [{ ...chapter("one"), color: "#c9dcf5" }, chapter("two")],
  unplacedChapters: [{ ...chapter("old"), color: "#d8eed8" }, chapter("new")],
  scenes: [
    ...story.scenes,
    scene("o1", "old", {
      precis: "<p>Fog</p>",
      importance: 4,
      target: 300,
      angle: null,
      color: "#f6c9c9",
      tags: [{ tag: "mara", intensity: 2.5, role: "lost" }],
    }),
    scene("o2", "old"),
  ],
};
const parts = (now: Story) =>
  [now.chapters, now.unplacedChapters].map((all) => all.map(({ id }) => id).join(" "));

test.each<[string, Parameters<typeof moveChapter>[2], string, string, string]>([
  ["old", { before: "two" }, "one old two", "new", "a b o1 o2 c x"],
  ["old", { endOf: "chapters" }, "one two old", "new", "a b c o1 o2 x"],
  ["one", { after: "old" }, "two", "old one new", "c o1 o2 a b x"],
  ["one", { endOf: "unplacedChapters" }, "two", "old new one", "c o1 o2 a b x"],
  ["new", { before: "old" }, "one two", "new old", "a b c o1 o2 x"],
])("%s moves to %o, with everything in it", (id, spot, book, outside, scenes) => {
  const { story: moved } = done(moveChapter(both, id, spot));
  expect(parts(moved)).toEqual([book, outside]);
  expect(order(moved)).toEqual(scenes.split(" "));
  // Not even the scenes know of it, and the chapters are the same ones in another place.
  expect(moved.scenes).toBe(both.scenes);
  expect(new Set(allChapters(moved))).toEqual(new Set(allChapters(both)));
  expect({ ...moved, chapters: [], unplacedChapters: [] }).toEqual({
    ...both,
    chapters: [],
    unplacedChapters: [],
  });
});

test("on the outer track a chapter stands where it is dropped, with its scenes in order", () => {
  const angles = (now: Story) =>
    Object.fromEntries(
      now.scenes.map(({ id, angle }) => [id, angle === null ? null : Math.round(angle)]),
    );
  const out = done(moveChapter(both, "one", { at: 200, beside: null })).story;
  expect(parts(out)).toEqual(["two", "old new one"]);
  expect(angles(out)).toMatchObject({ a: 200, b: 214, c: null });
  // Between the scenes of nothing else, and beside another chapter in the lists too.
  const beside = done(moveChapter(both, "one", { at: 90, beside: { before: "old" } })).story;
  expect(parts(beside)).toEqual(["two", "one old new"]);
  // One that is outside already keeps its place in the lists.
  const along = done(moveChapter(both, "old", { at: 300, beside: null })).story;
  expect(parts(along)).toEqual(parts(both));
  expect(angles(along)).toMatchObject({ o1: 300, o2: 314 });
  // Nothing else in them changes, and back in the book they have no place there.
  const back = done(moveChapter(out, "one", { before: "two" })).story;
  expect(parts(back)).toEqual(parts(both));
  expect(angles(back)).toMatchObject({ a: null, b: null });
  const bare = (now: Story) => now.scenes.map((one) => ({ ...one, angle: null }));
  expect(bare(back)).toEqual(bare(both));
  expect(moveChapter(both, "nobody", { at: 0, beside: null }).ok).toBe(false);
});

test("the book always has a chapter", () => {
  const alone = { ...both, chapters: [both.chapters[0]] };
  const out = done(moveChapter(alone, "one", { endOf: "unplacedChapters" })).story;
  expect(out.unplacedChapters.at(-1)).toBe(both.chapters[0]);
  expect(out.chapters).toMatchObject([{ title: "Chapter 1", color: null }]);
  expect(deleteChapter(alone, "one")).toEqual({ ok: false, problem: "last" });
  // Outside it need be none.
  const none = ["old", "new"].reduce((now, id) => done(deleteChapter(now, id)).story, both);
  expect(parts(none)).toEqual(["one two", ""]);
  expect(order(none)).toEqual(["a", "b", "c", "x", "o1", "o2"]);
});

test("a move to where a chapter is already changes nothing", () => {
  expect(done(moveChapter(both, "new", { endOf: "unplacedChapters" })).story).toBe(both);
  expect(done(moveChapter(both, "old", { before: "new" })).story).toBe(both);
});

test("an unplaced chapter is split into two, and has a number of its own", () => {
  const { story: split, thing } = done(splitChapterAt(both, "o2"));
  expect(parts(split)).toEqual(["one two", `old ${thing.id} new`]);
  expect(split.scenes.at(-1)?.chapter).toBe(thing.id);
  expect(chapterHeading(both, both.unplacedChapters[1])).toBe("Unplaced chapter 2 — new");
  expect(chapterHeading(both, both.chapters[1])).toBe("Chapter 2 — two");
});

test("a scene that comes into the book with its chapter has no place outside it any more", () => {
  const outside: Story = {
    ...story,
    chapters: [chapter("one")],
    unplacedChapters: [chapter("two"), chapter("three")],
    scenes: [scene("c", "two", { angle: 7 }), scene("x", null, { angle: 90 })],
  };
  const angles = (after: ReturnType<typeof moveChapter>) =>
    done(after).story.scenes.map(({ angle }) => angle);
  expect(angles(moveChapter(outside, "two", { after: "one" }))).toEqual([null, 90]);
  expect(angles(moveChapter(outside, "two", { after: "three" }))).toEqual([7, 90]);
});

test("a chapter that is gone can't move, be passed or be deleted", () => {
  const missing = { ok: false, problem: "missing" };
  expect(moveChapter(story, "gone", { before: "one" })).toEqual(missing);
  expect(moveChapter(story, "one", { after: "gone" })).toEqual(missing);
  expect(deleteChapter(story, "gone")).toEqual(missing);
});

test("several go at once, and their scenes stay in their order", () => {
  const { story: after, thing } = done(deleteChapters(story, ["two", "gone", "one"]));
  expect(thing.map(({ id }) => id)).toEqual(["one", "two"]);
  expect(after.chapters.map(({ id }) => id)).toEqual(["three"]);
  expect(after.scenes.every(({ chapter }) => chapter === null || chapter === "three")).toBe(true);
  expect(order(after)).toEqual(
    order(done(deleteChapter(done(deleteChapter(story, "one")).story, "two")).story),
  );
});

test("none of several goes when the book would have no chapter left, or none is there", () => {
  const all = story.chapters.map(({ id }) => id);
  expect(deleteChapters(story, all)).toEqual({ ok: false, problem: "last" });
  expect(deleteChapters(story, ["gone"])).toEqual({ ok: false, problem: "missing" });
});

test("a deleted chapter leaves its scenes at the end of the unplaced ones", () => {
  const { story: after, thing } = done(deleteChapter(story, "one"));
  expect(thing.id).toBe("one");
  expect(after.chapters.map(({ id }) => id)).toEqual(["two", "three"]);
  expect(order(after)).toEqual(["c", "x", "a", "b"]);
  // Only where they are has changed.
  const plain = (from: Story) =>
    new Map(from.scenes.map((each) => [each.id, { ...each, chapter: null, angle: null }]));
  expect(plain(after)).toEqual(plain(story));
  expect(after.scenes.find(({ id }) => id === "c")?.chapter).toBe("two");
  expect(after.tags).toBe(story.tags);
});

test("the scenes of a deleted unplaced chapter stay where they stand on the track", () => {
  const outside: Story = {
    ...story,
    unplacedChapters: [chapter("out"), chapter("other")],
    scenes: [
      scene("o1", "out", { angle: 40 }),
      scene("o2", "out", { angle: 200 }),
      scene("p", "other", { angle: 300 }),
      scene("x", null, { angle: 90 }),
    ],
  };
  const { story: after } = done(deleteChapter(outside, "out"));
  expect(after.unplacedChapters.map(({ id }) => id)).toEqual(["other"]);
  expect(order(after)).toEqual(["p", "x", "o1", "o2"]);
  const angles = after.scenes.map(({ id, angle, chapter: of }) => [id, of, angle]);
  expect(new Set(angles)).toEqual(
    new Set([
      ["o1", null, 40],
      ["o2", null, 200],
      ["p", "other", 300],
      ["x", null, 90],
    ]),
  );
});

test("the last chapter can't be deleted", () => {
  expect(deleteChapter(blank, blank.chapters[0].id)).toEqual({ ok: false, problem: "last" });
});

test("unplaced scenes show whichever chapters are chosen", () => {
  expect(isChapterShown([], "one")).toBe(true);
  expect(isChapterShown(["two"], "one")).toBe(false);
  expect(isChapterShown(["two"], "two")).toBe(true);
  const story: Story = {
    ...newStory(),
    chapters: ["one", "two"].map(chapter),
    unplacedChapters: [chapter("out")],
  };
  const isShown = shownScenes(story, ["two"]);
  const shown = ["one", "two", "out", null].filter((id) => isShown({ chapter: id }));
  expect(shown).toEqual(["two", "out", null]);
});

test("a chapter is split at a scene, and every scene keeps its place", () => {
  const story: Story = {
    ...blank,
    chapters: ["one", "two"].map((id) => ({ id, title: id, color: null })),
    scenes: [
      scene("d", "two"),
      scene("a", "one"),
      scene("loose", null),
      scene("b", "one", { precis: "<p>It snows.</p>" }),
      scene("c", "one"),
    ],
  };
  const order = storyOrder(story).map(({ id }) => id);
  for (const [at, rest] of [
    ["b", ["b", "c"]],
    ["c", ["c"]],
  ] as const) {
    const edit = splitChapterAt(story, at);
    if (!edit.ok) throw new Error(edit.problem);
    const { chapters, scenes } = edit.story;
    expect(chapters.map(({ title }) => title)).toEqual(["one", "New chapter", "two"]);
    expect(chapters[0]).toBe(story.chapters[0]);
    expect(scenes.filter(({ chapter }) => chapter === edit.thing.id).map(({ id }) => id)).toEqual(
      rest,
    );
    expect(storyOrder(edit.story).map(({ id }) => id)).toEqual(order);
    expect(scenes.map((each) => ({ ...each, chapter: null }))).toEqual(
      story.scenes.map((each) => ({ ...each, chapter: null })),
    );
  }
});

test("there is nothing to split off at a first scene, or at an unplaced one", () => {
  const story = { ...blank, scenes: [scene("a", blank.chapters[0].id), scene("loose", null)] };
  expect(splitChapterAt(story, "a")).toEqual({ ok: false, problem: "first" });
  expect(splitChapterAt(story, "loose")).toEqual({ ok: false, problem: "unplaced" });
  expect(splitChapterAt(story, "gone")).toEqual({ ok: false, problem: "missing" });
});

test("the heading of a chapter follows its place, and has its title where that says more", () => {
  const chapters = ["The storm", " ", "Chapter 3", "Chapter 9"].map((title, i) => ({
    ...blank.chapters[0],
    id: `c${i}`,
    title,
  }));
  const headings = (now: Story) => now.chapters.map((chapter) => chapterHeading(now, chapter));
  const now: Story = { ...blank, chapters };
  expect(headings(now)).toEqual([
    "Chapter 1 — The storm",
    "Chapter 2",
    "Chapter 3",
    "Chapter 4 — Chapter 9",
  ]);
  expect(headings({ ...now, kind: "play", chapters: chapters.toReversed() }).at(-1)).toBe(
    "Act 4 — The storm",
  );
});
