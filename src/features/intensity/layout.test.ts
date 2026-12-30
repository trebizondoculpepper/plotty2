import { expect, test } from "vite-plus/test";
import type { GraphLine } from "../../model/intensityGraph.ts";
import type { Tag } from "../../model/story.ts";
import {
  BOTTOM,
  haveRoom,
  isUnderArrows,
  layOut,
  sideBySide,
  spreadNames,
  TOP,
  yOf,
  pulledTo,
} from "./layout.ts";

const measure = (text: string) => text.length;
const tag = (name: string): Tag => ({
  id: name,
  name,
  otherNames: [],
  type: "theme",
  color: "#aa3333",
  icon: "",
  description: "",
  notes: "",
});
const line = (name: string, ...heights: number[]): GraphLine => ({
  tag: tag(name),
  points: [],
  assumed: [],
  unplaced: [],
  stretches: heights.slice(1).map((intensity, x) => ({
    from: { x, intensity: heights[x] },
    to: { x: x + 1, intensity },
    isSolid: true,
  })),
});

test("the range fills the height, with zero in the middle", () => {
  expect(yOf(5)).toBe(TOP);
  expect(yOf(-5)).toBe(BOTTOM);
  expect(yOf(0)).toBe((TOP + BOTTOM) / 2);
});

test("columns share the room, and are at least 44 wide", () => {
  const scene = {
    scene: {
      id: "",
      chapter: "",
      title: "",
      prompt: "",
      precis: "",
      text: "",
      notes: "",
      tags: [],
      color: null,
      stamps: [],
      importance: 2 as const,
      target: null,
      angle: null,
    },
    number: 1,
  };
  const graph = { columns: [scene, scene], unplaced: [], lines: [line("ab")] };
  const wide = layOut(graph, 652, measure);
  expect(wide.columnWidth).toBe((652 - 28 - 24) / 2);
  expect(wide.width).toBe(652);
  const narrow = layOut({ ...graph, unplaced: [scene.scene] }, 50, measure);
  expect(narrow.columnWidth).toBe(44);
  expect(narrow.x(1)).toBe(66);
  expect(narrow.unplacedX(0)).toBeGreaterThan(narrow.namesAt + narrow.namesWidth);
});

test("lines at the same height stand beside each other, and only there", () => {
  const offset = sideBySide([line("a", 1, 2), line("b", 1, 3)]);
  expect(offset("a", 0, 1)).toBe(-2.5);
  expect(offset("b", 0, 1)).toBe(2.5);
  expect(offset("a", 1, 2)).toBe(0);
  expect(offset("gone", 0, 1)).toBe(0);
  const many = Array.from({ length: 21 }, (_, i) => line(`${i}`, 0, 0));
  expect(sideBySide(many)("0", 0, 0)).toBe(-8);
});

test("names move apart, and stay as near to their lines as they can", () => {
  expect(spreadNames([100, 300])).toEqual([100, 300]);
  expect(spreadNames([100, 100, 90])).toEqual([110, 130, 90]);
  expect(spreadNames([BOTTOM, BOTTOM])).toEqual([BOTTOM - 20, BOTTOM]);
  const many = spreadNames(Array.from({ length: 40 }, () => 200));
  expect(Math.min(...many)).toBe(TOP - 20);
  expect(new Set(many).size).toBe(40);
  expect(spreadNames([])).toEqual([]);
});

test("roles show together only when none covers another", () => {
  const role = (text: string, x: number, y = 100) => ({ tag: "a", text, x, y });
  expect(haveRoom([role("ab", 0), role("ab", 40)], measure)).toBe(true);
  expect(haveRoom([role("ab", 0), role("abcd", 30)], measure)).toBe(false);
  expect(haveRoom([role("ab", 0), role("abcd", 30, 120)], measure)).toBe(true);
});

test("a role is under the arrows of its own point, and of one beside it when it is long", () => {
  const point = { left: 100, top: 200 };
  const isUnder = (text: string, x: number, y: number) =>
    isUnderArrows({ tag: "a", text, x, y }, point, measure);
  expect(isUnder("ab", 100, 188)).toBe(true);
  expect(isUnder("ab", 56, 188)).toBe(false);
  expect(isUnder("abcdefghijkl", 56, 188)).toBe(true);
  // Half a step higher and a whole step lower, it is out of the way.
  expect(isUnder("ab", 100, 166)).toBe(false);
  expect(isUnder("ab", 100, 240)).toBe(false);
});

test("a point that is dragged goes by half steps, and stays in the range", () => {
  // One whole step is 44 pixels.
  expect([0, 10, 12, 22, -44, 1000, -1000].map((down) => pulledTo(2, down))).toEqual([
    2, 2, 1.5, 1.5, 3, -5, 5,
  ]);
  expect(Object.is(pulledTo(0.5, 22), 0)).toBe(true);
});
