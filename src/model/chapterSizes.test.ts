import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { chapterSizes } from "./chapterSizes.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addChapter, addScene, newStory, type Story } from "./story.ts";

/** A chapter for each number, with as many scenes, and two that are unplaced. */
function story(...sizes: number[]): Story {
  let now = newStory();
  for (const [i, size] of sizes.entries()) {
    if (i > 0) now = addChapter(now).story;
    for (let n = 0; n < size; n++) now = done(addScene(now, now.chapters[i].id)).story;
  }
  return done(addScene(done(addScene(now, null)).story, null)).story;
}

const words = (now: Story) =>
  chapterSizes(now).map(({ scenes, isLargest }) => `${scenes}${isLargest ? " most" : ""}`);

test("every chapter is there in story order, with the largest marked", () => {
  expect(words(story(1, 3, 0))).toEqual(["1", "3 most", "0"]);
  expect(words(story(2, 0, 2))).toEqual(["2 most", "0", "2 most"]);
  expect(words(story(1, 1))).toEqual(["1 most", "1 most"]);
});

test("without anything to compare, none is the largest", () => {
  expect(words(story(3))).toEqual(["3"]);
  expect(words(story(0, 0))).toEqual(["0", "0"]);
  expect(words({ ...newStory(), chapters: [] })).toEqual([]);
});

test("a scene that moves counts where it goes", () => {
  const now = story(1, 2);
  const [first] = now.scenes;
  const moved = done(moveScenes(now, [first.id], { endOf: now.chapters[1].id })).story;
  expect(words(moved)).toEqual(["0", "3 most"]);
  const apart = done(moveScenes(now, [now.scenes[1].id], { endOf: null })).story;
  expect(words(apart)).toEqual(["1 most", "1 most"]);
});
