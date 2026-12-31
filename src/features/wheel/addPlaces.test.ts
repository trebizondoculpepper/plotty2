import { expect, test } from "vite-plus/test";
import { middleOf, TRACK } from "./geometry.ts";
import { placeAt, placesIn, placesOnTrack } from "./addPlaces.ts";

const wedge = (scene: string, start: number) => ({
  scene,
  title: scene.toUpperCase(),
  arc: { start, width: 90 },
});
const arc = { start: 0, width: 180 };

test("there is a place on each side of every scene, inside its own chapter", () => {
  const scenes = [wedge("a", 0), wedge("b", 90)];
  const places = placesIn({ chapter: "one", title: "One", arc, scenes });
  expect(places.map(({ name, angle, spots }) => [name, angle, spots])).toEqual([
    ["Add a scene before A, at the start of One", 1.5, [{ before: "a" }]],
    ["Add a scene between A and B, in One", 90, [{ after: "a" }, { before: "b" }]],
    ["Add a scene after B, at the end of One", 178.5, [{ after: "b" }]],
  ]);
  expect(placeAt(places, { before: "b" })).toBe(places[1]);
  expect(placeAt(places, { endOf: "one" })).toBeUndefined();
  expect(placeAt(places, null)).toBeUndefined();
});

test("a chapter without scenes has one place", () => {
  const [only, ...others] = placesIn({ chapter: "one", title: "One", arc, scenes: [] });
  expect(others).toEqual([]);
  expect(only).toMatchObject({
    name: "Add the first scene of One",
    angle: 90,
    spots: [{ endOf: "one" }],
  });
});

test("on the outer track, a scene and a chapter each have a place after what waits there", () => {
  const ring = new Map([
    ["a", 7],
    ["b", 21],
  ]);
  const places = placesOnTrack(ring, "act", { turn: 90, unit: 1 });
  expect(places.map(({ name, spots }) => [name, spots])).toEqual([
    ["Add an unplaced scene", [{ at: 35 }]],
    ["Add an unplaced act", []],
  ]);
  expect(places.map(({ angle }) => angle)).toEqual([125, 139]);
});

test("the two buttons on the outer track never cover each other, also on a full and small wheel", () => {
  for (const count of [0, 1, 25, 100]) {
    const ring = new Map(
      Array.from({ length: count }, (_, i) => [`s${i}`, (i * 360) / count] as const),
    );
    // On a wheel of 320 pixels, a pixel has nearly four units.
    for (const unit of [1, 4]) {
      const [scene, chapter] = placesOnTrack(ring, "chapter", { turn: 0, unit });
      const way = Math.abs(scene.angle - chapter.angle);
      const apart = 2 * middleOf(TRACK) * Math.sin((way * Math.PI) / 360);
      expect(apart, `${count} scenes`).toBeGreaterThan(24 * unit);
    }
  }
});
