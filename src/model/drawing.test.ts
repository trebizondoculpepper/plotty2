import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { anyStroke } from "../testing/edits.ts";
import {
  FULL,
  readDrawing,
  stacked,
  widthOf,
  withoutLast,
  withPoint,
  writeDrawing,
  type Point,
} from "./drawing.ts";

const EXAMPLE = "p0:u:2s.1e.5.-3/e0:64:0.0";

test("the example in the specification is read and written the same", () => {
  expect(readDrawing(EXAMPLE)).toEqual([
    {
      tool: "pen",
      ink: 0,
      width: 3,
      points: [
        { x: 100, y: 50 },
        { x: 105, y: 47 },
      ],
    },
    { tool: "eraser", ink: 0, width: 22, points: [{ x: 0, y: 0 }] },
  ]);
  expect(writeDrawing(readDrawing(EXAMPLE))).toBe(EXAMPLE);
  expect(readDrawing("")).toEqual([]);
  expect(writeDrawing([])).toBe("");
});

test("every drawing comes back as it was", async () => {
  await fc.assert(
    fc.property(fc.array(anyStroke, { maxLength: 6 }), (strokes) => {
      const text = writeDrawing(strokes);
      expect(readDrawing(text)).toEqual(strokes);
      expect(writeDrawing(readDrawing(text))).toBe(text);
    }),
  );
});

test("a stroke that makes no sense is skipped, and the rest stays", () => {
  for (const wrong of [
    "p0:u",
    "x0:u:1.1",
    "p0:u:1",
    "p0:u:1.",
    "p0:u:1.A",
    "p0:u:1.zzzzzzzzzzzz",
    ":u:1.1",
    "p0:u:1.1.2.?",
  ]) {
    expect(writeDrawing(readDrawing(`${wrong}/${EXAMPLE}/${wrong}`))).toBe(EXAMPLE);
  }
});

test("a colour or width that makes no sense is the first colour, or that of the pen", () => {
  expect(writeDrawing(readDrawing("m:u:1.1/m9:u:1.1/p3::1.1/p3:0:1.1/p3:-5:1.1/p3:u:1.-0"))).toBe(
    "m0:u:1.1/m0:u:1.1/p3:u:1.1/p3:u:1.1/p3:u:1.1/p3:u:1.0",
  );
});

test("points are on the paper, and not too near to each other", () => {
  const points = [
    { x: 10.4, y: 9.6 },
    { x: 11, y: 11 },
    { x: 12, y: 11 },
    { x: 700, y: -20 },
  ].reduce<readonly Point[]>(withPoint, []);
  expect(points).toEqual([
    { x: 10, y: 10 },
    { x: 12, y: 11 },
    { x: 620, y: 0 },
  ]);
});

test("a stroke is wider with more pressure", () => {
  expect(widthOf("marker", [])).toBe(14);
  expect(widthOf("pen", [0, 0])).toBe(1.8);
  expect(widthOf("pen", [0.4])).toBe(3);
  expect(widthOf("eraser", [1, 0.5])).toBe(29.7);
});

test("drawings lie on top of each other, unless that is too much", () => {
  expect(stacked(["", EXAMPLE, "", "p1:u:1.1"])).toBe(`${EXAMPLE}/p1:u:1.1`);
  expect(stacked(["", ""])).toBe("");
  const half = `p0:u:${"1.1.".repeat(FULL / 8)}1.1`;
  expect(stacked(["p1:u:1.1", half])).toBe(`p1:u:1.1/${half}`);
  expect(stacked([half, half])).toBe(half);
});

test("the last stroke can go", () => {
  expect(withoutLast(EXAMPLE)).toBe("p0:u:2s.1e.5.-3");
  expect(withoutLast("p0:u:1.1")).toBe("");
  expect(withoutLast("")).toBe("");
});
