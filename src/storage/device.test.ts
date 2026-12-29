// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import {
  keepChoice,
  keepList,
  keepPlace,
  keepSize,
  keepSwitch,
  readChoice,
  readList,
  readPlace,
  readSize,
  readSwitch,
} from "./device.ts";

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

test("a size is kept, and else it is what it starts with", () => {
  expect(readSize("contents", 300)).toBe(300);
  keepSize("contents", 420.5);
  expect(readSize("contents", 300)).toBe(420.5);
  localStorage.setItem("plotty.device.contents", "wide");
  expect(readSize("contents", 300)).toBe(300);
});

test("a list is kept, without what makes no sense and what is too much", () => {
  expect(readList("folded")).toEqual([]);
  keepList("folded", ["a", "b"]);
  expect(readList("folded")).toEqual(["a", "b"]);
  const many = Array.from({ length: 600 }, (_, i) => `c${i}`);
  keepList("folded", many);
  expect(readList("folded")).toEqual(many.slice(100));
  for (const [text, list] of [
    ["", []],
    ['{"a":1}', []],
    ['["a",1,null]', ["a"]],
  ] as const) {
    localStorage.setItem("plotty.device.folded", text);
    expect(readList("folded")).toEqual(list);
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
  keepSize("contents", 400);
  expect(readSize("contents", 300)).toBe(300);
  keepList("folded", ["a"]);
  expect(readList("folded")).toEqual([]);
});
