import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addChapter, addScene, newStory, type Story } from "./story.ts";
import { addIdea } from "./ideas.ts";
import { addTag } from "./tags.ts";
import { tabNames, type Thing } from "./tabNames.ts";

/** Arrival with Ash and ash, a chapter called Ash, two unplaced ones called Fog, and a tag and an idea called Ash. */
function example() {
  const chapter = addChapter(newStory(), { title: "Ash" });
  let { story }: { story: Story } = chapter;
  const things: Record<string, Thing> = { chapter: { kind: "chapter", id: chapter.thing.id } };
  for (const [key, title, isPlaced] of [
    ["first", "Ash", true],
    ["second", "ash ", true],
    ["third", "Snow", true],
    ["none", "", true],
    ["fog", "Fog", false],
    ["otherFog", "Fog", false],
  ] as const) {
    const edit = done(addScene(story, isPlaced ? story.chapters[0].id : null, { title }));
    ({ story } = edit);
    things[key] = { kind: "scene", id: edit.thing.id };
  }
  const tag = done(addTag(story, "Ash"));
  things.tag = { kind: "tag", id: tag.thing.id };
  const idea = done(addIdea(tag.story, "Ash\nIt falls all night."));
  things.idea = { kind: "idea", id: idea.thing.id };
  const names = (...keys: readonly string[]) =>
    tabNames(
      idea.story,
      keys.map((key) => things[key] ?? { kind: "scene", id: null }),
    ).map(({ name, where }) => [name, where]);
  return names;
}

test("a name that is there once needs nothing else", () => {
  expect(example()("first", "third", "none", "waiting")).toEqual([
    ["Ash", null],
    ["Snow", null],
    ["Untitled", null],
    ["Scene", null],
  ]);
});

test("equal names say where each is, whatever kind of thing it is", () => {
  expect(example()("first", "third", "second", "chapter", "tag", "idea")).toEqual([
    ["Ash", "Chapter 1, Scene 1"],
    ["Snow", null],
    ["ash ", "Chapter 1, Scene 2"],
    ["Ash", "Chapter 2"],
    ["Ash", "Tag"],
    ["Ash", "Idea"],
  ]);
});

test("those that nothing tells apart are counted", () => {
  expect(example()("fog", "otherFog")).toEqual([
    ["Fog", "Unplaced (1)"],
    ["Fog", "Unplaced (2)"],
  ]);
});

test("two things that are alike stay apart when one of them is open twice", () => {
  let story = newStory();
  const ids: string[] = [];
  for (const text of ["A bell", "A bell"]) {
    const added = done(addIdea(story, text, "object"));
    story = added.story;
    ids.push(added.thing.id);
  }
  const idea = (at: number, view: number | null) => ({ kind: "idea", id: ids[at], view }) as const;
  const names = (...all: readonly ReturnType<typeof idea>[]) =>
    tabNames(story, all).map(({ where }) => where);
  expect(names(idea(0, 1), idea(1, null), idea(0, 2))).toEqual([
    "Idea 1 (1)",
    "Idea 2",
    "Idea 1 (2)",
  ]);
  expect(names(idea(0, 1), idea(0, 2), idea(1, 1), idea(1, 2))).toEqual([
    "Idea 1 (1)",
    "Idea 1 (2)",
    "Idea 2 (1)",
    "Idea 2 (2)",
  ]);
  expect(names(idea(0, null), idea(1, null))).toEqual(["Idea (1)", "Idea (2)"]);
});

test("those about the same thing have the number that is in their titles", () => {
  const { story, thing } = addChapter(newStory(), { title: "Ash" });
  const view = (number: number | null) =>
    ({ kind: "chapter", id: thing.id, view: number }) as const;
  expect(tabNames(story, [view(2), view(1)])).toEqual([
    { name: "Ash", where: "Chapter 2 (2)" },
    { name: "Ash", where: "Chapter 2 (1)" },
  ]);
  // The other one can be somewhere else.
  expect(tabNames(story, [view(2)])).toEqual([{ name: "Ash", where: "Chapter 2 (2)" }]);
  expect(tabNames(story, [view(null)])).toEqual([{ name: "Ash", where: null }]);
});
