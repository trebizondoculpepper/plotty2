import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addSceneAt, keepAngles, moveScenes, unplacedMiddles } from "./sceneOrder.ts";
import { addScene, deleteScenes, newStory, type Story } from "./story.ts";
import { middlesOf, nextAngle, putAt, widthsOf } from "./track.ts";
import { slots } from "./wheelPlaces.ts";

/** A story with so many unplaced scenes that never got an angle, as in an older file. */
function older(count: number): { story: Story; ids: readonly string[] } {
  let story = newStory();
  for (let i = 0; i < count; i++) story = done(addScene(story, null)).story;
  return { story, ids: story.scenes.map(({ id }) => id) };
}

const angles = (story: Story) => [...unplacedMiddles(story).values()];

test("a scene stands where it was put, on an empty track and beside others", () => {
  const empty = done(addSceneAt(newStory(), { at: 120 }));
  expect(empty.thing).toMatchObject({ chapter: null, angle: 120 });
  const { story } = older(2);
  const four = done(addSceneAt(story, { at: 120 }));
  const nine = done(addSceneAt(four.story, { at: 270 }));
  // The two of the older story stay at the top.
  expect(angles(nine.story)).toEqual([7, 21, 120, 270]);
  expect(slots(nine.story).map(({ start }) => start)).toEqual([0, 14, 113, 263]);
});

test("the others move no further than they must, also across the top", () => {
  const { story } = older(0);
  const at = (now: Story, angle: number) => done(addSceneAt(now, { at: angle }));
  const near = [350, 4, 40, 200].reduce((now, angle) => at(now, angle).story, story);
  const added = at(near, 358);
  const now = unplacedMiddles(added.story);
  expect(added.thing.angle).toBe(358);
  expect([...now.values()].sort((a, b) => a - b)).toEqual([12, 40, 200, 344, 358]);
  // The gap stays when it goes again, and only the new one does.
  const rest = done(deleteScenes(added.story, [added.thing.id])).story;
  expect(angles(rest).sort((a, b) => a - b)).toEqual([12, 40, 200, 344]);
});

test("scenes keep their places when others are placed, deleted or added elsewhere", () => {
  const { story, ids } = older(4);
  const [first, second, third, fourth] = ids;
  const chapter = story.chapters[0].id;
  const placed = done(moveScenes(story, [first], { endOf: chapter })).story;
  expect(unplacedMiddles(placed)).toEqual(
    new Map([
      [second, 21],
      [third, 35],
      [fourth, 49],
    ]),
  );
  expect(placed.scenes.find(({ id }) => id === first)?.angle).toBeNull();
  const fewer = keepAngles(story, done(deleteScenes(story, [second])).story);
  expect(angles(fewer)).toEqual([7, 35, 49]);
  const more = keepAngles(fewer, done(addScene(fewer, null)).story);
  expect(angles(more)).toEqual([7, 35, 49, 63]);
  // Words don't touch a story that has no angles yet.
  const titled = { ...story, scenes: story.scenes.map((one) => ({ ...one, title: "New" })) };
  expect(keepAngles(story, titled)).toBe(titled);
});

test("a scene goes beside another one, and moves along the track", () => {
  const { story, ids } = older(3);
  const [first, second, third] = ids;
  const before = done(moveScenes(story, [third], { before: first })).story;
  expect(unplacedMiddles(before).get(third)).toBe(353);
  const between = done(moveScenes(story, [first], { after: second })).story;
  const now = unplacedMiddles(between);
  const [one, two, three] = [second, first, third].map((id) => now.get(id) ?? 0);
  expect(two - one).toBeGreaterThanOrEqual(13.9);
  expect(three - two).toBeGreaterThanOrEqual(13.9);
  const along = done(moveScenes(story, [first], { at: 180 })).story;
  expect(angles(along)).toEqual([21, 35, 180]);
  // Dropped where it is, there is nothing to undo.
  expect(done(moveScenes(along, [first], { at: 180 })).story).toBe(along);
  const block = done(moveScenes(story, [first, third], { at: 90 })).story;
  expect(angles(block)).toEqual([21, 90, 104]);
});

test("a scene has room however full the track is, and none covers another", () => {
  return fc.assert(
    fc.property(fc.array(fc.integer({ min: 0, max: 35999 }), { maxLength: 60 }), (places) => {
      const all = places.reduce(
        (now, place, i) => putAt(now, [`s${i}`], place / 100),
        middlesOf([]),
      );
      expect(all.size).toBe(places.length);
      if (places.length > 0) expect(all.get(`s${places.length - 1}`)).toBe(places.at(-1)! / 100);
      const widths = widthsOf(all);
      const slot = Math.min(14, 340 / Math.max(1, places.length));
      const sorted = [...all].sort(([, a], [, b]) => a - b);
      sorted.forEach(([id, middle], i) => {
        const [other, next] = sorted[(i + 1) % sorted.length];
        if (other === id) return;
        const gap = (next - middle + 360) % 360;
        expect(gap).toBeGreaterThan(slot - 0.1);
        expect(((widths.get(id) ?? 0) + (widths.get(other) ?? 0)) / 2).toBeLessThan(gap + 0.01);
      });
      expect(nextAngle(all)).toBeLessThan(360);
    }),
  );
});

test("the next place is after the last scene, or where there is most room", () => {
  const at = (...middles: readonly number[]) =>
    nextAngle(new Map(middles.map((middle, i) => [`s${i}`, middle])));
  expect(at()).toBe(7);
  expect(at(7, 21)).toBe(35);
  expect(at(10, 350)).toBe(180);
});

test("scenes without angles stand as if they came one by one, also when there are many", () => {
  for (const count of [1, 2, 24, 25, 60]) {
    const ids = Array.from({ length: count }, (_, i) => `s${i}`);
    const all = [...middlesOf(ids.map((id) => ({ id, angle: null }))).entries()];
    // The first has an angle here, so that the others are placed around it.
    const first = all[0]?.[1] ?? 0;
    const oneByOne = middlesOf(ids.map((id, i) => ({ id, angle: i === 0 ? first : null })));
    expect(all).toHaveLength(count);
    for (const [id, middle] of all) expect(oneByOne.get(id)).toBeCloseTo(middle, 6);
  }
});
