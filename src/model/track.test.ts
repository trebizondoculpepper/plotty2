import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addSceneAt, keepAngles, moveScenes, unplacedMiddles } from "./sceneOrder.ts";
import { addScene, deleteScenes, newStory, type Story } from "./story.ts";
import { middlesOf, nextAngle, putAt, widthsOf } from "./track.ts";
import { outerRing } from "./wheelPlaces.ts";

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
  expect(outerRing(nine.story).scenes.map(({ start }) => start)).toEqual([0, 14, 113, 263]);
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

test("a scene goes beside another one on the track, also when their order stays the same", () => {
  const first = done(addSceneAt(newStory(), { at: 120 }));
  const second = done(addSceneAt(first.story, { at: 270 }));
  const [a, b] = [first.thing.id, second.thing.id];
  const beside = done(moveScenes(second.story, [a], { before: b })).story;
  expect(unplacedMiddles(beside)).toEqual(
    new Map([
      [a, 256],
      [b, 270],
    ]),
  );
  // Once it is there, there is nothing to undo.
  expect(done(moveScenes(beside, [a], { before: b })).story).toBe(beside);
});

test("a new scene makes room only where it goes", () => {
  // They fill the track but for one gap, so that a slot anywhere else would move some of them.
  const { story } = older(30);
  const spread = {
    ...story,
    scenes: story.scenes.map((one, i) => ({ ...one, angle: i * 12 })),
  };
  const before = angles(spread);
  const placed = done(addSceneAt(spread, { endOf: story.chapters[0].id }));
  expect(placed.thing.angle).toBeNull();
  expect(angles(placed.story).filter((angle) => angle !== null)).toEqual(before);
  const beside = done(addSceneAt(spread, { at: 180 }));
  expect(beside.thing.angle).toBe(180);
  // Those on the other side of the track have room enough, and stay.
  const far = spread.scenes.filter(({ angle }) => angle < 60 || angle > 300);
  const now = unplacedMiddles(beside.story);
  expect(far.map(({ id }) => now.get(id))).toEqual(far.map(({ angle }) => angle));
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

test("a scene that is dropped on the track comes last in lists, wherever it stands", () => {
  const { story, ids } = older(3);
  const [first, second, third] = ids;
  const moved = done(moveScenes(story, [second], { at: 2 })).story;
  expect(moved.scenes.map(({ id }) => id)).toEqual([first, third, second]);
  const added = done(addSceneAt(story, { at: 2 }));
  expect(added.story.scenes.map(({ id }) => id)).toEqual([...ids, added.thing.id]);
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

test("legacy track positions fill one arc and are reused while turning", () => {
  const { story, ids } = older(1000);
  const positions = unplacedMiddles(story);
  expect(positions.size).toBe(1000);
  expect(positions.get(ids[0])).toBe(0.17);
  expect(positions.get(ids[999])).toBe(339.83);
  expect(unplacedMiddles(story)).toBe(positions);
  expect(story.scenes.every((scene) => scene.angle === null)).toBe(true);
});
