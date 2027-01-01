import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { importanceOf } from "./sceneWeight.ts";
import { addScene, editScene, newStory, weighScene } from "./story.ts";

const { story, thing: scene } = done(addScene(newStory(), null));

test("a new scene is of standard importance and has no target", () => {
  expect(scene).toMatchObject({ importance: 2, target: null });
});

test("importance changes apart from the rest", () => {
  const major = done(weighScene(story, scene.id, 4));
  expect(major.thing).toEqual({ ...scene, importance: 4 });
  const written = done(editScene(major.story, scene.id, { text: "<p>Two words</p>" }));
  expect(written.thing.importance).toBe(4);
  expect(weighScene(story, "gone", 4)).toEqual({ ok: false, problem: "missing" });
});

test("only four importances exist", () => {
  expect([0, 1, 2, 3, 4, 5, 2.5].map(importanceOf)).toEqual([null, 1, 2, 3, 4, null, null]);
});
