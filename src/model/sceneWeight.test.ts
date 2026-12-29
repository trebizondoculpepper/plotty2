import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { importanceOf, MOST_WORDS, readTarget } from "./sceneWeight.ts";
import { addScene, editScene, newStory, weighScene } from "./story.ts";

const { story, thing: scene } = done(addScene(newStory(), null));

test("a new scene is of standard importance and has no target", () => {
  expect(scene).toMatchObject({ importance: 2, target: null });
});

test("importance and target change apart from each other and from the rest", () => {
  const major = done(weighScene(story, scene.id, { importance: 4 }));
  expect(major.thing).toEqual({ ...scene, importance: 4 });
  const both = done(weighScene(major.story, scene.id, { target: 1500 }));
  expect(both.thing).toEqual({ ...scene, importance: 4, target: 1500 });
  const written = done(editScene(both.story, scene.id, { text: "<p>Two words</p>" }));
  expect(written.thing).toMatchObject({ importance: 4, target: 1500 });
  expect(done(weighScene(both.story, scene.id, { target: null })).thing.target).toBeNull();
});

test("a target of zero isn't the same as none", () => {
  expect(done(weighScene(story, scene.id, { target: 0 })).thing.target).toBe(0);
});

test("what can't be a target is refused, and so is a scene that is gone", () => {
  for (const target of [-1, 1.5, Number.NaN, MOST_WORDS + 1]) {
    expect(weighScene(story, scene.id, { target })).toEqual({ ok: false, problem: "target" });
  }
  expect(weighScene(story, "gone", { target: 1 })).toEqual({ ok: false, problem: "missing" });
});

test("only four importances exist", () => {
  expect([0, 1, 2, 3, 4, 5, 2.5].map(importanceOf)).toEqual([null, 1, 2, 3, 4, null, null]);
});

test("a target can be typed with commas and spaces", () => {
  expect(["1500", " 1,500 ", "0", "", "  "].map(readTarget)).toEqual([1500, 1500, 0, null, null]);
  for (const typed of ["many", "-5", "1.5", "1e3", "1000001"]) {
    expect(readTarget(typed)).toBe("wrong");
  }
});
