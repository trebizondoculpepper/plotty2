import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { alongRadius, drawn, point, RING, textPath, wedgePath } from "./geometry.ts";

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
