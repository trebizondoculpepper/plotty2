import { expect, test } from "vite-plus/test";
import { chapterSpotOn, spotInChapter, spotOn } from "./drop.ts";
import { CHAPTER_RING, drawn, RING, TRACK, turned } from "./geometry.ts";

const four = ["a", "b", "c", "d"].map((scene, i) => ({
  scene,
  arc: drawn({ start: i * 90, width: 90 }),
}));
// The first is in an unplaced chapter.
const track = ["x", "y"].map((scene, i) => ({
  ...{ scene, arc: { start: i * 14, width: 14 }, isInChapter: i === 0 },
}));
const places = { ring: four, track, waiting: [], empty: [], turn: 0, isShown: () => true };

function at(radius: number, angle: number, more: Partial<Parameters<typeof spotOn>[2]> = {}) {
  const radians = (angle * Math.PI) / 180;
  const [x, y] = [radius * Math.sin(radians), -radius * Math.cos(radians)];
  return spotOn(x, y, { ...places, ...more });
}

test("on the ring, a scene lands before or after the one under the pointer", () => {
  expect(at(300, 20)).toEqual({ before: "a" });
  expect(at(300, 70)).toEqual({ after: "a" });
  expect(at(300, 100)).toEqual({ before: "b" });
  expect(at(300, 340)).toEqual({ after: "d" });
  // The gap at the top.
  expect(at(300, 0.1)).toEqual({ before: "a" });
  expect(at(300, 359.9)).toEqual({ after: "d" });
});

test("on the track, a scene stands where it is dropped, or beside one of an unplaced chapter", () => {
  expect(at(500, 2)).toEqual({ before: "x" });
  expect(at(500, 12)).toEqual({ after: "x" });
  expect(at(500, 20)).toEqual({ at: 20 });
  expect(at(500, 200)).toEqual({ at: 200 });
  expect(at(500, 200, { track: [] })).toEqual({ at: 200 });
});

test("an unplaced chapter without scenes takes them where it stands on the track", () => {
  const waiting = [{ chapter: "later", arc: { start: 40, width: 14 } }];
  expect(at(500, 45, { waiting })).toEqual({ endOf: "later" });
  expect(at(500, 60, { waiting })).toEqual({ at: 60 });
  expect(at(500, 2, { waiting })).toEqual({ before: "x" });
});

test("a chapter lands before or after another that shows, also when the wheel is turned", () => {
  const chapterAt = (radius: number, angle: number, turn = 0) => {
    const chapters = four.map(({ scene, arc }) => ({
      ...{ chapter: scene, arc: turned(arc, turn), isShown: scene !== "d" },
    }));
    const radians = (angle * Math.PI) / 180;
    const outside = {
      chapters: [
        { chapter: "cut", arc: { start: 350, width: 30 }, otherArcs: [{ start: 90, width: 14 }] },
        { chapter: "b", arc: { start: 200, width: 14 } },
      ],
      turn: 30,
    };
    const [x, y] = [radius * Math.sin(radians), -radius * Math.cos(radians)];
    return chapterSpotOn(x, y, chapters, outside, "b");
  };
  expect(chapterAt(455, 20)).toEqual({ before: "a" });
  expect(chapterAt(300, 70)).toEqual({ after: "a" });
  expect(chapterAt(455, 190)).toEqual({ before: "c" });
  expect(chapterAt(300, 20, 90)).toBeNull();
  expect(chapterAt(300, 110, 90)).toEqual({ before: "a" });
  // Over itself, over one that doesn't show, in the hub and outside.
  for (const [radius, angle] of [
    [520, 205],
    [300, 100],
    [300, 300],
    [100, 20],
    [TRACK.outer + 32, 20],
  ])
    expect(chapterAt(radius, angle)).toBeNull();
  // On the outer track, at a free place, or at the edge of a band, also across the start.
  expect(chapterAt(520, 150)).toEqual({ at: 120, beside: null });
  expect(chapterAt(520, 355)).toEqual({ at: 320, beside: { before: "cut" } });
  expect(chapterAt(520, 15)).toEqual({ at: 350, beside: { after: "cut" } });
  expect(chapterAt(520, 100)).toEqual({ at: 74, beside: { after: "cut" } });
});

test("nothing lands in the hub or outside the wheel", () => {
  expect(at(RING.inner - 9, 20)).toEqual({ before: "a" });
  expect(at(RING.inner - 11, 20)).toBeNull();
  expect(at(TRACK.outer + 19, 200)).toEqual({ at: 200 });
  expect(at(TRACK.outer + 21, 200)).toBeNull();
});

test("scenes of chapters that don't show take nothing beside them", () => {
  const isShown = (scene: string) => scene === "b";
  expect(at(300, 20, { isShown })).toBeNull();
  expect(at(300, 100, { isShown })).toEqual({ before: "b" });
});

test("a chapter without scenes takes them in its own part of the ring", () => {
  const empty = [
    { chapter: "one", arc: drawn({ start: 0, width: 12 }) },
    { chapter: "three", arc: drawn({ start: 348, width: 12 }) },
  ];
  const ring = [{ scene: "a", arc: drawn({ start: 12, width: 336 }) }];
  expect(at(300, 5, { ring, empty })).toEqual({ endOf: "one" });
  expect(at(300, 20, { ring, empty })).toEqual({ before: "a" });
  expect(at(300, 340, { ring, empty })).toEqual({ after: "a" });
  expect(at(300, 355, { ring, empty })).toEqual({ endOf: "three" });
  // On both sides of the top, and on the band of the chapters.
  expect(at(300, 0.1, { ring, empty })).toEqual({ endOf: "one" });
  expect(at(300, 359.9, { ring, empty })).toEqual({ endOf: "three" });
  expect(at(460, 355, { ring, empty })).toEqual({ endOf: "three" });
  expect(at(300, 5, { ring, empty, isShown: (id) => id === "three" })).toBeNull();
  const whole = [{ chapter: "one", arc: drawn({ start: 0, width: 360 }) }];
  expect(at(300, 200, { ring: [], empty: whole })).toEqual({ endOf: "one" });
});

test("where two chapters meet, a scene can go to the end of one or the start of the next", () => {
  // They meet at 90 degrees, and the last and the first at the top.
  expect(at(300, 89)).toEqual({ after: "a" });
  expect(at(300, 91)).toEqual({ before: "b" });
  expect(at(300, 359)).toEqual({ after: "d" });
  expect(at(300, 1)).toEqual({ before: "a" });
});

test("in a chapter, a scene lands at the nearest edge, however the wheel is turned", () => {
  const drop = (angle: number, turn = 0, radius = 150) => {
    const radians = (angle * Math.PI) / 180;
    const ring = four.map(({ scene, arc }) => ({
      scene,
      arc: { start: arc.start + turn, width: arc.width },
    }));
    return spotInChapter(radius * Math.sin(radians), -radius * Math.cos(radians), ring, "one");
  };
  expect(drop(20)).toEqual({ before: "a" });
  expect(drop(70)).toEqual({ after: "a" });
  expect(drop(359.9)).toEqual({ after: "d" });
  expect(drop(20, 350)).toEqual({ before: "a" });
  expect(drop(345, 350)).toEqual({ after: "d" });
  expect(drop(20, 180)).toEqual({ before: "c" });
  expect(drop(20, 0, 5)).toEqual({ before: "a" });
  expect(drop(20, 0, CHAPTER_RING.outer + 21)).toBeNull();
  expect(spotInChapter(0, 0, [], "one")).toEqual({ endOf: "one" });
});

test("a turned wheel takes drops where it is drawn, also on the track", () => {
  const empty = [{ chapter: "one", arc: drawn({ start: 0, width: 12 }) }];
  const ring = ["a", "b", "c"].map((scene, i) => ({
    scene,
    arc: drawn({ start: 12 + i * 116, width: 116 }),
  }));
  for (const turn of [0, 1, 90, 200.25, 345, 359]) {
    const now = {
      turn,
      track: track.map(({ arc, ...one }) => ({ ...one, arc: turned(arc, turn) })),
      ring: ring.map(({ scene, arc }) => ({ scene, arc: turned(arc, turn) })),
      empty: empty.map(({ chapter, arc }) => ({ chapter, arc: turned(arc, turn) })),
    };
    for (const angle of [0.1, 5, 20, 100, 130, 200, 250, 340, 359.9]) {
      expect(at(300, angle + turn, now)).toEqual(at(300, angle, { ring, empty }));
    }
    expect(at(500, 2 + turn, now)).toEqual({ before: "x" });
    expect(at(500, 200 + turn, now)).toEqual({ at: 200 });
  }
});
