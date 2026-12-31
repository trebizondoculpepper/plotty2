import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addSceneAt, moveScenes } from "./sceneOrder.ts";
import { addChapter, addScene, newStory } from "./story.ts";
import { bookCircle, chapterWedges, outerRing } from "./wheelPlaces.ts";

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
  expect(outerRing(story)).toEqual({ scenes: [], groups: [] });
  const add = (count: number) => {
    for (let i = 0; i < count; i++) story = done(addScene(story, null)).story;
    return outerRing(story).scenes.map(({ start, width }) => [start, width]);
  };
  expect(add(2)).toEqual([
    [0, 14],
    [14, 14],
  ]);
  const many = add(32);
  expect(many).toHaveLength(34);
  expect(many[33]).toEqual([330, 10]);
});

/** Two unplaced chapters, Cut with two scenes and Later without, and two scenes in none. */
function grouped() {
  let { story, thing: cut } = addChapter(newStory(), { title: "Cut" }, "unplacedChapters");
  const second = addChapter(story, { title: "Later" }, "unplacedChapters");
  ({ story } = second);
  const add = (chapter: string | null) => {
    const edit = done(addScene(story, chapter));
    ({ story } = edit);
    return edit.thing.id;
  };
  const ids = [add(cut.id), add(cut.id), add(null), add(null)];
  return { story, cut: cut.id, later: second.thing.id, ids };
}

test("each unplaced chapter has a group, also without scenes, and so have the scenes in none", () => {
  const { story, cut, later } = grouped();
  expect(outerRing(story).groups).toEqual([
    { chapter: cut, isEmpty: false, parts: [{ start: 0, width: 28 }] },
    { chapter: later, isEmpty: true, parts: [{ start: 56, width: 14 }] },
    { chapter: null, isEmpty: false, parts: [{ start: 28, width: 28 }] },
  ]);
  // The empty one is no scene.
  expect(outerRing(story).scenes).toHaveLength(4);
});

test("a group is in several parts when its scenes stand apart, and whole across the top", () => {
  const { story, cut, ids } = grouped();
  const apart = done(moveScenes(story, [ids[1]], { at: 200 })).story;
  const back = {
    ...apart,
    scenes: apart.scenes.map((scene) => (scene.id === ids[1] ? { ...scene, chapter: cut } : scene)),
  };
  const parts = (now: typeof story) => outerRing(now).groups[0].parts;
  expect(parts(back)).toEqual([
    { start: 0, width: 14 },
    { start: 193, width: 14 },
  ]);
  const over = {
    ...back,
    scenes: back.scenes.map((scene) => (scene.id === ids[1] ? { ...scene, angle: 353 } : scene)),
  };
  expect(parts(over)).toEqual([{ start: 346, width: 28 }]);
});

test("the first scene of an unplaced chapter comes where the chapter stood", () => {
  const { story, later } = grouped();
  const added = done(addSceneAt(story, { endOf: later }));
  const { groups, scenes } = outerRing(added.story);
  expect(groups[1]).toEqual({
    ...{ chapter: later, isEmpty: false },
    parts: [{ start: 56, width: 14 }],
  });
  // Nothing else moved.
  expect(scenes.slice(0, 4)).toEqual(outerRing(story).scenes);
  const [ash] = story.scenes;
  const moved = done(moveScenes(story, [ash.id], { endOf: later })).story;
  expect(outerRing(moved).scenes.find(({ scene }) => scene === ash.id)).toMatchObject({
    start: 56,
  });
});

test("a chapter without scenes moves no scene, also on a full ring", () => {
  let { story } = addChapter(newStory(), {});
  for (let i = 0; i < 26; i++) story = done(addScene(story, null)).story;
  story = { ...story, scenes: story.scenes.map((one, i) => ({ ...one, angle: (i * 360) / 26 })) };
  const middles = (now: typeof story) =>
    outerRing(now).scenes.map(({ start, width }) => (start + width / 2) % 360);
  const withEmpty = addChapter(story, { title: "Later" }, "unplacedChapters").story;
  const before = middles(story).toSorted((a, b) => a - b);
  middles(withEmpty)
    .toSorted((a, b) => a - b)
    .forEach((middle, i) => expect(middle).toBeCloseTo(before[i], 1));
  // It has a part of its own, which covers none of them.
  const [{ parts }] = outerRing(withEmpty).groups;
  const [{ start, width }] = parts;
  expect(width).toBeGreaterThan(5);
  for (const scene of outerRing(withEmpty).scenes) {
    const from = (scene.start - start + 360) % 360;
    expect(from >= width - 0.02 && from + scene.width <= 360.02).toBe(true);
  }
});

test("a scene of another chapter always parts a band, however narrow it is", () => {
  let { story } = addChapter(newStory(), { title: "One" }, "unplacedChapters");
  ({ story } = addChapter(story, { title: "Two" }, "unplacedChapters"));
  const [one, two] = story.unplacedChapters;
  for (let i = 0; i < 400; i++) story = done(addScene(story, null)).story;
  story = {
    ...story,
    scenes: story.scenes.map((scene, i) => ({
      ...scene,
      chapter: i % 2 === 0 ? one.id : two.id,
      angle: i * 0.85,
    })),
  };
  const { groups } = outerRing(story);
  expect(groups.map(({ parts }) => parts.length)).toEqual([200, 200]);
});
