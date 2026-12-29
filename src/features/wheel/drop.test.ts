import { expect, test } from "vite-plus/test";
import { spotOn } from "./drop.ts";
import { drawn, RING, TRACK } from "./geometry.ts";

const four = ["a", "b", "c", "d"].map((scene, i) => ({
  scene,
  arc: drawn({ start: i * 90, width: 90 }),
}));
const track = ["x", "y"].map((scene, i) => ({ scene, arc: { start: i * 14, width: 14 } }));
const places = { ring: four, track, isShown: () => true, chapter: "one" };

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

test("on the track, a scene is unplaced, and stands where it is dropped", () => {
  expect(at(500, 2)).toEqual({ before: "x" });
  expect(at(500, 12)).toEqual({ after: "x" });
  expect(at(500, 200)).toEqual({ endOf: null });
  expect(at(500, 200, { track: [] })).toEqual({ endOf: null });
});

test("nothing lands in the hub or outside the wheel", () => {
  expect(at(RING.inner - 9, 20)).toEqual({ before: "a" });
  expect(at(RING.inner - 11, 20)).toBeNull();
  expect(at(TRACK.outer + 19, 200)).toEqual({ endOf: null });
  expect(at(TRACK.outer + 21, 200)).toBeNull();
});

test("scenes of chapters that don't show take nothing beside them", () => {
  const isShown = (scene: string) => scene === "b";
  expect(at(300, 20, { isShown })).toBeNull();
  expect(at(300, 100, { isShown })).toEqual({ before: "b" });
  // A chapter without scenes takes them anywhere on the ring.
  expect(at(300, 20, { isShown: () => false })).toEqual({ endOf: "one" });
  expect(at(300, 20, { ring: [] })).toEqual({ endOf: "one" });
});
