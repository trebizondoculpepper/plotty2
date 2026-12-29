// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { keepSwitch, readSwitch } from "./device.ts";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test("a switch keeps its place, and starts as it is told", () => {
  expect(readSwitch("quotes", true)).toBe(true);
  expect(readSwitch("quotes", false)).toBe(false);
  keepSwitch("quotes", false);
  expect(readSwitch("quotes", true)).toBe(false);
  keepSwitch("quotes", true);
  expect(readSwitch("quotes", false)).toBe(true);
  expect(readSwitch("colours", false)).toBe(false);
});

test("a browser that keeps nothing does no harm", () => {
  const refuse = () => {
    throw new DOMException("No", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  keepSwitch("quotes", false);
  expect(readSwitch("quotes", true)).toBe(true);
});
