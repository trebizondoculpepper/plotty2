// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

beforeEach(() => vi.resetModules());

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

/** As if the page had just opened. */
const open = () => import("./tips.ts");

test("a tip that was closed stays closed on this device, and the others don't", async () => {
  const tips = await open();
  expect(tips.isTipOpen("track")).toBe(true);
  tips.closeTip("track");
  tips.closeTip("track");
  expect(tips.isTipOpen("track")).toBe(false);
  expect(tips.isTipOpen("points")).toBe(true);
  vi.resetModules();
  const later = await open();
  expect(later.isTipOpen("track")).toBe(false);
  expect(later.isTipOpen("points")).toBe(true);
  later.resetTips();
  expect(later.isTipOpen("track")).toBe(true);
});

test("whoever shows tips hears of each change", async () => {
  const tips = await open();
  const heard = vi.fn();
  const stop = tips.onTipsChange(heard);
  tips.closeTip("notes");
  tips.resetTips();
  expect(heard).toHaveBeenCalledTimes(2);
  stop();
  tips.closeTip("notes");
  expect(heard).toHaveBeenCalledTimes(2);
});

test("two tabs don't open each other's tips again", async () => {
  const one = await open();
  expect(one.isTipOpen("points")).toBe(true);
  vi.resetModules();
  const other = await open();
  other.closeTip("points");
  one.closeTip("notes");
  vi.resetModules();
  const later = await open();
  expect(later.isTipOpen("points")).toBe(false);
  expect(later.isTipOpen("notes")).toBe(false);
});

test("in a browser that keeps nothing, a tip stays closed until the page closes", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });
  const tips = await open();
  tips.closeTip("points");
  expect(tips.isTipOpen("points")).toBe(false);
});
