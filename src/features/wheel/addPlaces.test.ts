import { expect, test } from "vite-plus/test";
import { placeAt, placeOnTrack, placesIn } from "./addPlaces.ts";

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

test("a chapter without scenes and the outer track have one place each", () => {
  const [only, ...others] = placesIn({ chapter: "one", title: "One", arc, scenes: [] });
  expect(others).toEqual([]);
  expect(only).toMatchObject({
    name: "Add the first scene of One",
    angle: 90,
    spots: [{ endOf: "one" }],
  });
  expect(placeOnTrack([]).angle).toBe(6);
  expect(placeOnTrack([wedge("x", 0)])).toMatchObject({ angle: 96, spots: [{ endOf: null }] });
});
