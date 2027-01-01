import { expect, test } from "vite-plus/test";
import { choose, NOTHING, present, step, type Selection, takeOut } from "./selection.ts";

const ORDER = ["a", "b", "c", "d", "e"];
const one = (id: string) => choose(NOTHING, id, ORDER);
const chosen = (selection: Selection) => selection.chosen.join(" ");

test("choosing a scene chooses only that one", () => {
  expect(choose(one("a"), "c", ORDER)).toEqual({ chosen: ["c"], anchor: "c", last: "c" });
});

test("toggling adds a scene, and takes it out again", () => {
  const two = choose(one("a"), "c", ORDER, { toggle: true });
  expect(chosen(two)).toBe("a c");
  expect(chosen(choose(two, "a", ORDER, { toggle: true }))).toBe("c");
  expect(chosen(choose(one("a"), "a", ORDER, { toggle: true }))).toBe("");
});

test("a range goes both ways from the last scene that was chosen without Shift", () => {
  const down = choose(one("b"), "d", ORDER, { range: true });
  expect(chosen(down)).toBe("b c d");
  expect(chosen(choose(down, "a", ORDER, { range: true }))).toBe("a b");
  const toggled = choose(one("a"), "d", ORDER, { toggle: true });
  expect(chosen(choose(toggled, "e", ORDER, { range: true }))).toBe("d e");
});

test("a range without a start that shows is only the scene itself", () => {
  expect(chosen(choose(NOTHING, "c", ORDER, { range: true }))).toBe("c");
  expect(chosen(choose(one("b"), "c", ["c", "d"], { range: true }))).toBe("c");
});

test("a step chooses the next or previous scene, and stops at the ends", () => {
  expect(chosen(step(one("b"), ORDER, 1))).toBe("c");
  expect(chosen(step(one("b"), ORDER, -1))).toBe("a");
  expect(step(one("e"), ORDER, 1)).toEqual(one("e"));
  expect(step(one("a"), ORDER, -1)).toEqual(one("a"));
});

test("with nothing chosen, a step starts at the first or the last scene", () => {
  expect(chosen(step(NOTHING, ORDER, 1))).toBe("a");
  expect(chosen(step(NOTHING, ORDER, -1))).toBe("e");
  expect(chosen(step({ ...one("c"), chosen: [] }, ORDER, 1))).toBe("a");
  expect(step(NOTHING, [], 1)).toBe(NOTHING);
});

test("steps with a range grow and shrink it", () => {
  const three = step(step(one("b"), ORDER, 1, true), ORDER, 1, true);
  expect(chosen(three)).toBe("b c d");
  expect(chosen(step(three, ORDER, -1, true))).toBe("b c");
});

test("a scene that is taken out leaves the others, and the next step starts at one of them", () => {
  const all = { chosen: ["a", "b", "d"], anchor: "d", last: "d" };
  expect(takeOut(all, "b")).toEqual({ chosen: ["a", "d"], anchor: "d", last: "d" });
  expect(takeOut(all, "d")).toEqual({ chosen: ["a", "b"], anchor: "b", last: "b" });
  expect(takeOut(one("a"), "a")).toEqual(NOTHING);
});

test("scenes that are gone are no longer selected, and the rest follow the view", () => {
  const all = { chosen: ["d", "a", "c"], anchor: "d", last: "d" };
  expect(chosen(present(all, ORDER))).toBe("a c d");
  expect(chosen(present(all, ["c", "b", "a"]))).toBe("c a");
});
