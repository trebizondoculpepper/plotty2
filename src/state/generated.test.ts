// @vitest-environment jsdom
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { highlightsIn } from "../model/passages.ts";
import { placedIn } from "../model/placement.ts";
import { newStory, type Scene, type Story } from "../model/story.ts";
import { brokenByEdit, brokenContracts } from "../testing/contracts.ts";
import { anyEdit } from "../testing/edits.ts";
import { changeStory, newHistory, redo, undo } from "./history.ts";

/** Makes any change to the story itself an error. */
function frozen<Value>(value: Value): Value {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(frozen);
  }
  return value;
}

const edits = fc.array(anyEdit, { minLength: 1, maxLength: 80, size: "max" });

test("whatever is done to a story, its contracts hold, and undo and redo are exact", async () => {
  await fc.assert(
    fc.property(edits, (all) => {
      const before: Story[] = [frozen(newStory())];
      let history = newHistory(before[0]);
      all.forEach((edit, i) => {
        const next = changeStory(history, edit.run, (i + 1) * 1000);
        expect(brokenContracts(frozen(next.story))).toEqual([]);
        expect(brokenByEdit(history.story, next.story, edit)).toEqual([]);
        if (next === history) return;
        expect(undo(next).story).toBe(history.story);
        expect(redo(undo(next)).story).toBe(next.story);
        history = next;
        before.push(next.story);
      });
      while (before.length > 0) {
        expect(history.story).toBe(before.pop());
        history = undo(history);
      }
    }),
    { numRuns: 300 },
  );
});

test("the edits that are generated reach every part of a story", async () => {
  const seen = new Set<string>();
  for (const all of await fc.sample(edits, { numRuns: 300, seed: 1 })) {
    const story = all.reduce((now, { run }) => run(now), newStory());
    const isPlaced = placedIn(story);
    if (story.scenes.some(({ chapter }) => chapter === null)) seen.add("unplaced");
    if (story.scenes.some((scene) => scene.chapter !== null && !isPlaced(scene)))
      seen.add("in an unplaced chapter");
    if (story.scenes.some(isPlaced)) seen.add("placed");
    if (story.scenes.some(({ tags }) => tags.length > 1)) seen.add("several tags");
    if (story.scenes.some(({ tags }) => tags.some(({ intensity }) => intensity === 0)))
      seen.add("zero");
    if (story.tags.some(({ type }) => type !== "unknown")) seen.add("typed");
    if (story.tags.some(({ icon, color }) => icon !== null && color === null)) seen.add("own icon");
    if (story.ideas.some(({ became }) => became.length > 1)) seen.add("used twice");
    if (story.ideas.some(({ belongsTo }) => new Set(belongsTo.map(({ kind }) => kind)).size > 1))
      seen.add("belongs to both");
    if (story.ideas.some(({ passages }) => passages.length > 1)) seen.add("several passages");
    const resolved = story.ideas.filter(({ where }) => where === "retired");
    if (resolved.some(({ belongsTo }) => belongsTo.length > 0)) seen.add("resolved, and belongs");
    if (resolved.some(({ passages }) => passages.length > 0)) seen.add("resolved notes");
    if (story.ideas.some(({ tags }) => tags.length > 0)) seen.add("tagged ideas");
    if (resolved.length > 0) seen.add("resolved");
    if (story.scenes.some(({ precis }) => highlightsIn(precis).length > 1)) seen.add("two notes");
  }
  expect([...seen].sort()).toEqual([
    "belongs to both",
    "in an unplaced chapter",
    "own icon",
    "placed",
    "resolved",
    "resolved notes",
    "resolved, and belongs",
    "several passages",
    "several tags",
    "tagged ideas",
    "two notes",
    "typed",
    "unplaced",
    "used twice",
    "zero",
  ]);
});

test("the contracts notice what is wrong", () => {
  const story = newStory();
  const scene: Scene = {
    id: "s",
    title: "",
    prompt: "",
    color: "#FFF",
    precis: '<p><mark data-n="s">Fog</mark></p>',
    text: "",
    notes: "",
    chapter: "gone",
    tags: [
      { tag: "gone", intensity: 0.3, role: " " },
      { tag: "gone", intensity: 1, role: "" },
    ],
    stamps: [
      { kind: "star", words: "" },
      { kind: "star", words: "" },
    ],
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a wrong one on purpose
    importance: 9 as Scene["importance"],
    angle: null,
    target: -1,
  };
  const idea = {
    id: "s",
    text: "",
    type: "event",
    x: 0.5,
    y: 0,
    where: "retired",
    reason: "",
    color: null,
    tags: [],
    became: [
      { kind: "tag", id: "gone" },
      { kind: "tag", id: "gone" },
    ],
    belongsTo: [
      { kind: "chapter", id: "s" },
      { kind: "chapter", id: "s" },
    ],
    drawing: "p0:u",
    passages: [{ id: "s", scene: "gone", words: "" }],
  } as const;
  const link = { between: ["s", "gone"], label: " fog" } as const;
  const wrong: Story = {
    ...story,
    chapters: [],
    scenes: [scene],
    ideas: [idea],
    links: [link, link],
  };
  expect(brokenContracts(wrong)).toEqual([
    "no two things have the same id",
    "a story has a chapter",
    "s has a colour, or none",
    "scene s has an importance that exists",
    "scene s has a target in whole words, or none",
    "scene s has clean stamps, one of each kind",
    "scene s is in a chapter of the story",
    "scene s has a tag once",
    "scene s has tags of the story",
    "scene s has an intensity that exists",
    "scene s has a clean role",
    "scene s has highlights only of its own notes",
    "idea s has a clean sketch that isn't too large",
    "idea s is about scenes of the story",
    "idea s lies on whole pixels or nowhere",
    "idea s became each thing once",
    "idea s became things of the story",
    "idea s belongs to each thing once",
    "idea s belongs to things of the story",
    "idea s has each tag once",
    "two ideas have one link at most",
    "links join ideas of the story",
    "links have clean labels",
    "story order has every scene once",
    "the chapters fill the circle",
  ]);
});
