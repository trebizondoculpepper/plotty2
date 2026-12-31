import { expect, test } from "vite-plus/test";
import { newStamp } from "../../model/stamps.ts";
import { RING, TRACK } from "./geometry.ts";
import { bulbOnRing, bulbOnTrack, onRing, onTrack, roomFor, STAMP } from "./stampPlaces.ts";

const five = (["question", "fix", "keep", "star", "rewrite"] as const).map((kind) =>
  newStamp(kind),
);

test("stamps stand between the hub and the title of their scene", () => {
  expect(roomFor([], RING, null)).toEqual(RING);
  const place = onRing(RING, { start: 80, width: 20 });
  expect(place(0).angle).toBe(90);
  expect(place(0).radius - STAMP).toBeGreaterThan(RING.inner);
  // The fourth mark says how many more there are.
  expect(place(3).radius + STAMP).toBeLessThanOrEqual(roomFor(five, RING, null).inner + 4);
  expect(roomFor(five, RING, null)).toEqual(roomFor(five.slice(0, 4), RING, null));
});

test("on the track they stand side by side in the middle, from left to right", () => {
  const [above, below] = [0, 180].map((start) => onTrack(five.slice(0, 3), { start, width: 14 }));
  expect([above(1).angle, below(1).angle]).toEqual([7, 187]);
  expect(above(0).angle).toBeLessThan(above(2).angle);
  expect(below(0).angle).toBeGreaterThan(below(2).angle);
  expect(above(0).radius - STAMP).toBeGreaterThan(TRACK.inner);
});

test("a bulb comes after the stamps, and farther out in a narrow scene, where it covers no other", () => {
  const wide = { start: 80, width: 20 };
  expect(bulbOnRing([], RING, wide)).toEqual({ ...onRing(RING, wide)(0), size: STAMP });
  expect(bulbOnRing(five, RING, wide)).toEqual({ ...onRing(RING, wide)(4), size: STAMP });
  for (const scenes of [1, 8, 40, 100, 200]) {
    const width = 360 / scenes;
    const { radius, size } = bulbOnRing([], RING, { start: 0, width });
    const room = 2 * radius * Math.tan(((Math.min(width, 90) / 2) * Math.PI) / 180);
    if (scenes <= 100) expect(size).toBe(STAMP);
    expect(room, `of ${scenes}`).toBeGreaterThan(2 * size);
    const title = roomFor([], RING, bulbOnRing([], RING, { start: 0, width }));
    expect(title.outer - title.inner, `of ${scenes}`).toBeGreaterThan(80);
  }
});

test("on the track a bulb is at the end that has no grip", () => {
  const { angle } = bulbOnTrack([], { start: 40, width: 14 });
  expect(angle).toBeGreaterThan(50);
  expect(angle).toBeLessThan(54);
  expect(bulbOnTrack([], { start: 40, width: 1 }).angle).toBe(40.5);
});

test("on the track a bulb never covers a stamp", () => {
  const DEGREE = Math.PI / 180;
  for (const width of [1, 3, 5, 8, 14, 60]) {
    for (const many of [1, 2, 3, 5]) {
      const stamps = five.slice(0, many);
      const arc = { start: 40, width };
      const bulb = bulbOnTrack(stamps, arc);
      const place = onTrack(stamps, arc);
      for (let i = 0; i < Math.min(many, 4); i++) {
        const { radius, angle } = place(i);
        const x = bulb.radius * Math.sin((bulb.angle - angle) * DEGREE);
        const y = bulb.radius * Math.cos((bulb.angle - angle) * DEGREE) - radius;
        expect(Math.hypot(x, y), `${many} on ${width}`).toBeGreaterThanOrEqual(2 * STAMP);
      }
    }
  }
});
