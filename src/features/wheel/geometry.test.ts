import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  alongRadius,
  drawn,
  into,
  middle,
  point,
  RING,
  textPath,
  turned,
  wedgePath,
} from "./geometry.ts";

test("angles go clockwise from the top", () => {
  expect([0, 90, 180, 270].map((angle) => point(100, angle))).toEqual([
    "0 -100",
    "100 0",
    "0 100",
    "-100 0",
  ]);
});

test("the top stays free, and equal parts stay equal", () => {
  expect(drawn({ start: 0, width: 360 })).toEqual({ start: 0.75, width: 358.5 });
  const [first, second] = [0, 180].map((start) => drawn({ start, width: 180 }));
  expect(first.width).toBe(second.width);
  expect(first.start + first.width).toBe(180);
  expect(second.start + second.width).toBe(359.25);
});

test("a single scene goes the long way round", () => {
  expect(wedgePath(RING, { start: 90, width: 90 })).toBe(
    "M 190 0 L 440 0 A 440 440 0 0 1 0 440 L 0 190 A 190 190 0 0 0 190 0 Z",
  );
  expect(wedgePath(RING, drawn({ start: 0, width: 360 }))).toContain("A 440 440 0 1 1");
});

test("no words stand on their heads, whatever the angle", () => {
  return fc.assert(
    fc.property(fc.double({ min: 0, max: 360, noNaN: true }), (angle) => {
      const { turn, side } = alongRadius(angle);
      expect(Math.abs(turn)).toBeLessThanOrEqual(90);
      // The side and the turn together give back the angle.
      const radians = (turn * Math.PI) / 180;
      const x = side * Math.cos(radians);
      expect(x).toBeCloseTo(Math.sin((angle * Math.PI) / 180), 6);
      const [, fromX, , , , , , , , toX] = textPath(100, { start: angle - 5, width: 10 }).split(
        " ",
      );
      expect(Number(toX)).toBeGreaterThanOrEqual(Number(fromX));
    }),
  );
});

test("a part keeps its width and its place among the others when the wheel turns", () => {
  expect(turned({ start: 300, width: 80 }, 0)).toEqual({ start: 300, width: 80 });
  expect(turned({ start: 300, width: 80 }, 90)).toEqual({ start: 30, width: 80 });
  // Across the top.
  expect(middle({ start: 300, width: 80 })).toBe(340);
  expect(middle({ start: 340, width: 80 })).toBe(20);
  expect(middle({ start: -45, width: 90 })).toBe(0);
  expect(into({ start: 340, width: 80 }, 10)).toBe(30);
  expect(into({ start: 10, width: 80 }, 0)).toBe(350);
});
