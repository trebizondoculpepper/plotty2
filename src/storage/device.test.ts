// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { keepChoice, readChoice, keepPlace, keepSwitch, readPlace, readSwitch } from "./device.ts";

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

test("a choice is kept, and one that doesn't exist counts as none", () => {
  const read = () => readChoice("autosave", ["browser", "tab"], "browser");
  expect(read()).toBe("browser");
  keepChoice("autosave", "tab");
  expect(read()).toBe("tab");
  keepChoice("autosave", "cloud");
  expect(read()).toBe("browser");
});

test("a place is kept, and anything else in its stead counts as none", () => {
  const place = { x: -5, y: 6.5, width: 500, height: 400 };
  expect(readPlace("scene")).toBeNull();
  keepPlace("scene", place);
  expect(readPlace("scene")).toEqual(place);
  for (const nonsense of ["", "{", "[1,2,3]", '[1,2,3,"4"]', "[1,2,3,null]", '{"x":1}', "5"]) {
    localStorage.setItem("plotty.device.scene", nonsense);
    expect(readPlace("scene")).toBeNull();
  }
});

test("a browser that keeps nothing does no harm", () => {
  const refuse = () => {
    throw new DOMException("No", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  keepSwitch("quotes", false);
  expect(readSwitch("quotes", true)).toBe(true);
  keepPlace("scene", { x: 1, y: 2, width: 3, height: 4 });
  expect(readPlace("scene")).toBeNull();
  keepChoice("autosave", "tab");
  expect(readChoice("autosave", ["tab"], "tab")).toBe("tab");
});
