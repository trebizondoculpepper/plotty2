import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addChapter, addScene, newStory } from "./story.ts";
import { bookCircle, chapterWedges, slots } from "./wheelPlaces.ts";

test("placed scenes share the circle equally, and unplaced ones have no part of it", () => {
  let story = newStory();
  const chapter = story.chapters[0].id;
  expect(bookCircle(story).scenes).toEqual([]);
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const added = done(addScene(story, chapter));
    story = done(addScene(added.story, null)).story;
    ids.push(added.thing.id);
  }
  expect(bookCircle(story).scenes).toEqual([
    { scene: ids[0], start: 0, width: 120 },
    { scene: ids[1], start: 120, width: 120 },
    { scene: ids[2], start: 240, width: 120 },
  ]);
  const unplaced = done(moveScenes(story, [ids[0]], { endOf: null })).story;
  expect(bookCircle(unplaced).scenes).toEqual([
    { scene: ids[1], start: 0, width: 180 },
    { scene: ids[2], start: 180, width: 180 },
  ]);
});

/** A story with a chapter for each number, which has so many scenes. */
function withScenes(...counts: readonly number[]) {
  const blank = newStory();
  const [scene] = done(addScene(blank, null)).story.scenes;
  return {
    chapters: counts.map((_, i) => ({ ...blank.chapters[0], id: `c${i}` })),
    scenes: counts.flatMap((count, i) =>
      Array.from({ length: count }, (_, j) => ({ ...scene, id: `s${i}${j}`, chapter: `c${i}` })),
    ),
  };
}

test("a chapter is as wide as its scenes, and an empty one has a small part in its place", () => {
  const { chapters, scenes } = bookCircle(withScenes(2, 0, 1));
  expect(chapters).toEqual([
    { chapter: "c0", start: 0, width: 232, isEmpty: false },
    { chapter: "c1", start: 232, width: 12, isEmpty: true },
    { chapter: "c2", start: 244, width: 116, isEmpty: false },
  ]);
  expect(scenes.map(({ scene, start, width }) => [scene, start, width])).toEqual([
    ["s00", 0, 116],
    ["s01", 116, 116],
    ["s20", 244, 116],
  ]);
});

test("without any scenes the chapters share the circle", () => {
  expect(bookCircle(withScenes(0)).chapters).toEqual([
    { chapter: "c0", start: 0, width: 360, isEmpty: true },
  ]);
  expect(bookCircle(withScenes(0, 0, 0)).chapters.map(({ start }) => start)).toEqual([0, 120, 240]);
});

test("many empty chapters leave most of the circle to the scenes", () => {
  const { chapters, scenes } = bookCircle(withScenes(...Array<number>(30).fill(0), 3));
  expect(chapters[0].width).toBe(3);
  expect(scenes[0]).toEqual({ scene: "s300", start: 90, width: 90 });
});

test("the parts of the chapters fill the circle, one after the other", () => {
  return fc.assert(
    fc.property(fc.array(fc.nat(9), { minLength: 1, maxLength: 20 }), (counts) => {
      const { chapters, scenes } = bookCircle(withScenes(...counts));
      let end = 0;
      for (const { start, width } of chapters) {
        expect(start).toBeCloseTo(end, 6);
        expect(width).toBeGreaterThan(0);
        end = start + width;
      }
      expect(end).toBeCloseTo(360, 6);
      expect(scenes).toHaveLength(counts.reduce((sum, count) => sum + count, 0));
    }),
  );
});

test("each chapter has a circle of its own, without the unplaced scenes", () => {
  const start = newStory();
  const [first] = start.chapters;
  const second = addChapter(start, { title: "Two" });
  let { story } = second;
  const ids: string[] = [];
  for (const chapter of [first.id, second.thing.id, null, second.thing.id]) {
    const added = done(addScene(story, chapter));
    ({ story } = added);
    ids.push(added.thing.id);
  }
  expect(chapterWedges(story, first.id)).toEqual([{ scene: ids[0], start: 0, width: 360 }]);
  expect(chapterWedges(story, second.thing.id)).toEqual([
    { scene: ids[1], start: 0, width: 180 },
    { scene: ids[3], start: 180, width: 180 },
  ]);
  expect(chapterWedges(newStory(), "none")).toEqual([]);
});

test("unplaced scenes wait one after the other, closer together when there are many", () => {
  const start = newStory();
  let story = done(addScene(start, start.chapters[0].id)).story;
  expect(slots(story)).toEqual([]);
  const add = (count: number) => {
    for (let i = 0; i < count; i++) story = done(addScene(story, null)).story;
    return slots(story).map(({ start, width }) => [start, width]);
  };
  expect(add(2)).toEqual([
    [0, 14],
    [14, 14],
  ]);
  const many = add(32);
  expect(many).toHaveLength(34);
  expect(many[33]).toEqual([330, 10]);
});
