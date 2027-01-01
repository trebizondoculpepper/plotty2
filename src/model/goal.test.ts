import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveChapter, splitChapterAt } from "./chapters.ts";
import {
  firstUnit,
  goalOf,
  goalOfScene,
  MOST,
  readGoal,
  setGoal,
  UNITS,
  type Goal,
  type GoalOf,
} from "./goal.ts";
import { hasSizes } from "./sceneSizes.ts";
import { addChapter, addScene, editChapter, newStory } from "./story.ts";
import { chooseKind } from "./storyKind.ts";

const blank = newStory();
const [{ id: act }] = blank.chapters;
const { story, thing: scene } = done(addScene(addChapter(blank).story, act));
const WORDS: Goal = { unit: "words", number: 1500 };
const MINUTES: Goal = { unit: "minutes", number: 45 };
const PARTS: readonly GoalOf[] = [
  { kind: "story" },
  { kind: "chapter", id: act },
  { kind: "scene", id: scene.id },
];

const goals = ({ chapters, scenes, ...rest }: typeof story) => [
  goalOf(rest),
  ...chapters.map(goalOf),
  ...scenes.map(goalOfScene),
];

test("the story, a chapter and a scene have no target at first, and each gets its own", () => {
  expect(goals(story)).toEqual([null, null, null, null]);
  const all = [WORDS, MINUTES, WORDS];
  const set = PARTS.reduce((now, of, i) => done(setGoal(now, of, all[i])).story, story);
  expect(goals(set)).toEqual([WORDS, MINUTES, null, WORDS]);
  const none = PARTS.reduce((now, of) => done(setGoal(now, of, null)).story, set);
  expect(none).toEqual(story);
});

test("a scene has one unit at a time, and minutes are no words for the wheel", () => {
  const of = PARTS[2];
  const timed = done(setGoal(done(setGoal(story, of, WORDS)).story, of, MINUTES)).story.scenes[0];
  expect(timed).toMatchObject({ target: null, minutes: 45 });
  expect(hasSizes([timed], "target")).toBe(false);
  const again = done(setGoal({ ...story, scenes: [timed] }, of, WORDS)).story.scenes[0];
  expect(again).toEqual({ ...scene, target: 1500 });
});

test("zero words is a target, and not the same as none", () => {
  for (const of of PARTS) {
    const set = done(setGoal(story, of, { unit: "words", number: 0 })).story;
    expect(goals(set).filter(Boolean)).toEqual([{ unit: "words", number: 0 }]);
  }
});

test("what can’t be a target is refused, and so is a part that is gone", () => {
  for (const of of PARTS) {
    for (const unit of UNITS) {
      for (const number of [-1, 1.5, Number.NaN, MOST + 1, ...(unit === "minutes" ? [0] : [])]) {
        expect(setGoal(story, of, { unit, number })).toEqual({ ok: false, problem: "goal" });
      }
    }
  }
  for (const kind of ["chapter", "scene"] as const) {
    expect(setGoal(story, { kind, id: "gone" }, WORDS)).toEqual({ ok: false, problem: "missing" });
  }
});

test("the same target again changes nothing", () => {
  for (const of of PARTS) {
    const set = done(setGoal(story, of, MINUTES)).story;
    expect(done(setGoal(set, of, { ...MINUTES })).story).toBe(set);
  }
});

test("a target stays when its chapter is renamed, moved and split, and when the kind changes", () => {
  const two = done(addScene(story, act));
  const of = PARTS[1];
  const set = done(setGoal(two.story, of, MINUTES)).story;
  const named = done(editChapter(set, act, { title: "The ball" })).story;
  const moved = done(moveChapter(named, act, { endOf: "unplacedChapters" })).story;
  expect(moved.unplacedChapters.map(goalOf)).toEqual([MINUTES]);
  const split = done(splitChapterAt(named, two.thing.id));
  expect(split.story.chapters.map(goalOf)).toEqual([MINUTES, null, null]);
  expect(goals(chooseKind(named, "play"))).toEqual(goals(named));
});

test("a play begins with minutes, and a novel with words", () => {
  expect([firstUnit(blank), firstUnit(chooseKind(blank, "play"))]).toEqual(["words", "minutes"]);
});

test("a target can be typed with commas and spaces", () => {
  const read = (typed: string) => readGoal(typed, "words");
  expect(["1500", " 1,500 ", "0", "", "  "].map(read)).toEqual([
    WORDS,
    WORDS,
    { unit: "words", number: 0 },
    null,
    null,
  ]);
  for (const typed of ["many", "-5", "1.5", "1e3", "1000001"]) {
    for (const unit of UNITS) expect(readGoal(typed, unit)).toBe("wrong");
  }
  expect(readGoal("45", "minutes")).toEqual(MINUTES);
  expect(readGoal("0", "minutes")).toBe("wrong");
});
