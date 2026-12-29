import { expect, test } from "vite-plus/test";
import { newStamp } from "../../model/stamps.ts";
import { RING, TRACK } from "./geometry.ts";
import { onRing, onTrack, roomFor, STAMP } from "./stampPlaces.ts";

const five = (["question", "fix", "keep", "star", "rewrite"] as const).map((kind) =>
  newStamp(kind),
);

test("stamps stand between the hub and the title of their scene", () => {
  expect(roomFor([], RING)).toEqual(RING);
  const place = onRing(RING, { start: 80, width: 20 });
  expect(place(0).angle).toBe(90);
  expect(place(0).radius - STAMP).toBeGreaterThan(RING.inner);
  // The fourth mark says how many more there are.
  expect(place(3).radius + STAMP).toBeLessThanOrEqual(roomFor(five, RING).inner + 4);
  expect(roomFor(five, RING)).toEqual(roomFor(five.slice(0, 4), RING));
});

test("on the track they stand side by side in the middle, from left to right", () => {
  const [above, below] = [0, 180].map((start) => onTrack(five.slice(0, 3), { start, width: 14 }));
  expect([above(1).angle, below(1).angle]).toEqual([7, 187]);
  expect(above(0).angle).toBeLessThan(above(2).angle);
  expect(below(0).angle).toBeGreaterThan(below(2).angle);
  expect(above(0).radius - STAMP).toBeGreaterThan(TRACK.inner);
});
