import { expect, test } from "vite-plus/test";
import { inside, reopened, sized, withinReach } from "./windowPlace.ts";

const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };
const SCREEN = { width: 1200, height: 800 };
const place = (x: number, y: number, width = 500, height = 400) => ({ x, y, width, height });

test("a size stays within its limits and within the screen", () => {
  expect(sized(place(5, 6), LIMITS, SCREEN)).toEqual(place(5, 6));
  expect(sized(place(5, 6, 10, 10), LIMITS, SCREEN)).toEqual(place(5, 6, 320, 160));
  expect(sized(place(5, 6, 9999, 9999), LIMITS, SCREEN)).toEqual(place(5, 6, 1000, 800));
  expect(sized(place(5, 6), LIMITS, { width: 390, height: 300 })).toEqual(place(5, 6, 390, 300));
  // The smallest size counts for more than a tiny screen.
  expect(sized(place(5, 6), LIMITS, { width: 100, height: 100 })).toEqual(place(5, 6, 320, 160));
});

test("a window can't be dragged out of reach", () => {
  expect(withinReach(place(-100, 700), SCREEN)).toEqual(place(-100, 700));
  expect(withinReach(place(-9999, -50), SCREEN)).toEqual(place(-420, 0));
  expect(withinReach(place(9999, 9999), SCREEN)).toEqual(place(1120, 760));
});

test("a window that was left off the screen opens inside it", () => {
  expect(reopened(place(-100, 700), SCREEN)).toEqual(place(-100, 700));
  expect(reopened(place(1150, 20), SCREEN)).toEqual(place(700, 20));
  expect(reopened(place(20, 790), SCREEN)).toEqual(place(20, 400));
  expect(inside(place(24, 240), { width: 390, height: 300 })).toEqual(place(0, 0));
});
