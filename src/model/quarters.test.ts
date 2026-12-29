import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { evenSpread, quarters } from "./quarters.ts";
import { addScene, newStory } from "./story.ts";

test("ten scenes are spread two, two, and then one each", () => {
  expect(evenSpread(10)).toEqual([2, 2, 1, 1, 1, 1, 1, 1]);
});

test("the spread leaves no scene out, and no section has two more than another", () => {
  return fc.assert(
    fc.property(fc.nat(500), (count) => {
      const spread = evenSpread(count);
      expect(spread.reduce((sum, each) => sum + each, 0)).toBe(count);
      expect(spread[0] - spread[7]).toBeLessThanOrEqual(1);
      expect(spread).toEqual(spread.toSorted((a, b) => b - a));
    }),
  );
});

test("a chapter goes through the four colours, and unplaced scenes have none", () => {
  let story = newStory();
  const chapter = story.chapters[0].id;
  const ids = Array.from({ length: 10 }, () => {
    const added = done(addScene(story, chapter));
    story = added.story;
    return added.thing.id;
  });
  const loose = done(addScene(story, null));
  const found = quarters(loose.story);
  expect(ids.map((id) => found.get(id))).toEqual([1, 1, 1, 1, 2, 2, 3, 3, 4, 4]);
  expect(found.has(loose.thing.id)).toBe(false);
});
