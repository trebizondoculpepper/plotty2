import { expect, test } from "vite-plus/test";
import { newStamp } from "../../model/stamps.ts";
import { CHAPTER_RING, CHAPTERS, RING, TRACK, TRACK_CHAPTERS } from "./geometry.ts";
import {
  besideBulb,
  bulbOnBand,
  bulbOnRing,
  bulbOnTrack,
  onRing,
  onTrack,
  roomFor,
  STAMP,
} from "./stampPlaces.ts";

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
  for (const ring of [RING, CHAPTER_RING]) {
    // The narrowest is what 98 scenes have beside two with a goal of many words.
    for (const width of [359, 45, 9, 3.6, 1.8, 0.896, 0.3]) {
      for (const stamps of [[], five]) {
        const bulb = bulbOnRing(stamps, ring, { start: 0, width });
        const room = 2 * bulb.radius * Math.sin(((Math.min(width, 90) / 2) * Math.PI) / 180);
        expect(room, `${width}`).toBeGreaterThan(2 * bulb.size);
        if (ring === RING && width >= 3.6) expect(bulb.size).toBe(STAMP);
        const title = roomFor(stamps, ring, bulb);
        expect(title.outer - title.inner, `${width}`).toBeGreaterThan(40);
      }
    }
  }
});

test("on the track a bulb is at the end that has no grip", () => {
  const { angle } = bulbOnTrack([], { start: 40, width: 14 });
  expect(angle).toBeGreaterThan(50);
  expect(angle).toBeLessThan(54);
  // A narrow one is within its scene, and the title beside it.
  for (const width of [0.5, 1, 3, 14]) {
    const arc = { start: 40, width };
    const bulb = bulbOnTrack([], arc);
    const aside = (bulb.size / bulb.radius) * (180 / Math.PI);
    expect(bulb.angle + aside, `${width}`).toBeLessThanOrEqual(40 + width);
    expect(bulb.angle - aside, `${width}`).toBeGreaterThanOrEqual(40);
    const title = besideBulb(arc, bulb);
    expect(title.start + title.width).toBeLessThanOrEqual(Math.max(40, bulb.angle - aside) + 1e-9);
  }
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
        expect(Math.hypot(x, y), `${many} on ${width}`).toBeGreaterThanOrEqual(STAMP + bulb.size);
      }
    }
  }
});

test("in the band of chapters a bulb is within its chapter, and the title beside it", () => {
  for (const band of [CHAPTERS, TRACK_CHAPTERS]) {
    for (const width of [0.3, 1.5, 3, 10, 90, 359]) {
      const arc = { start: 40, width };
      const bulb = bulbOnBand(band, arc);
      const aside = (bulb.size / bulb.radius) * (180 / Math.PI);
      expect(bulb.angle - aside, `${width}`).toBeGreaterThanOrEqual(40);
      expect(bulb.angle + aside, `${width}`).toBeLessThanOrEqual(40 + width);
      expect(bulb.size).toBeLessThan((band.outer - band.inner) / 2);
      const title = besideBulb(arc, bulb);
      expect(title.start + title.width).toBeLessThanOrEqual(
        Math.max(40, bulb.angle - aside) + 1e-9,
      );
    }
  }
});
