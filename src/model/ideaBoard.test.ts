import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import {
  spotBeside,
  APART,
  boardFor,
  CARD,
  freeSpot,
  indexInRows,
  inRows,
  middleFor,
  movedTogether,
  randomSpot,
  snapped,
  spotOnSide,
  tidied,
  type Spot,
} from "./ideaBoard.ts";

const VIEW = { width: 600, height: 400 };
const spots = fc.array(
  fc.record({ x: fc.integer({ min: -800, max: 3000 }), y: fc.integer({ min: -800, max: 3000 }) }),
  { maxLength: 40 },
);

function overlap(a: Spot, b: Spot): boolean {
  return Math.abs(a.x - b.x) < CARD.width && Math.abs(a.y - b.y) < CARD.height;
}

test("a card snaps to the nearest place, 146 apart across and 98 down, from 14", () => {
  expect(snapped({ x: 14, y: 14 })).toEqual({ x: 14, y: 14 });
  expect(snapped({ x: 86, y: 62 })).toEqual({ x: 14, y: 14 });
  expect(snapped({ x: 88, y: 64 })).toEqual({ x: 160, y: 112 });
});

test("cards fill rows, and a card that is held has a place among them", () => {
  expect([0, 3, 4].map((index) => inRows(index, 4))).toEqual([
    { x: 14, y: 14 },
    { x: 452, y: 14 },
    { x: 14, y: 112 },
  ]);
  for (const index of [0, 3, 4, 9]) {
    expect(indexInRows(inRows(index, 4), 4, 10)).toBe(index);
  }
  expect(indexInRows({ x: 5000, y: 0 }, 4, 10)).toBe(3);
  expect(indexInRows({ x: 5000, y: 5000 }, 4, 10)).toBe(9);
  expect(indexInRows({ x: -90, y: -90 }, 4, 10)).toBe(0);
});

test("tidying goes from top to bottom and left to right, and keeps the order of the list", () => {
  const cards = [
    { id: "late", x: 20, y: 30 },
    { id: "right", x: 25, y: 10 },
    { id: "first", x: 20, y: 10 },
  ];
  expect(tidied(cards)).toEqual([
    { id: "late", x: 160, y: 14 },
    { id: "right", x: 14, y: 112 },
    { id: "first", x: 14, y: 14 },
  ]);
});

test("tidying puts every card on a place of its own on the board, and doing it again changes nothing", async () => {
  await fc.assert(
    fc.property(spots, (cards) => {
      const tidy = tidied(cards);
      expect(tidy.map(snapped)).toEqual(tidy);
      expect(tidy.every(({ x, y }) => x >= 14 && y >= 14)).toBe(true);
      expect(new Set(tidy.map(({ x, y }) => `${x} ${y}`)).size).toBe(cards.length);
      expect(tidied(tidy)).toEqual(tidy);
    }),
  );
});

test("a spot without a card is in the first rows, clear of every card", async () => {
  expect(freeSpot([])).toEqual({ x: 14, y: 14 });
  expect(freeSpot([{ x: 100, y: 50 }])).toEqual({ x: 306, y: 14 });
  await fc.assert(
    fc.property(spots, (cards) => {
      const spot = freeSpot(cards);
      expect(cards.some((card) => overlap(card, spot))).toBe(false);
    }),
  );
});

test("the board is twice as wide as its view, and grows to hold every card", async () => {
  expect(boardFor([], VIEW)).toEqual({ x: 0, y: 0, width: 1200, height: 400 });
  expect(boardFor([{ x: 1300, y: -50 }], VIEW)).toEqual({ x: 0, y: -50, width: 1432, height: 450 });
  await fc.assert(
    fc.property(spots, (cards) => {
      const board = boardFor(cards, VIEW);
      for (const { x, y } of cards) {
        expect(x >= board.x && x + CARD.width <= board.x + board.width).toBe(true);
        expect(y >= board.y && y + CARD.height <= board.y + board.height).toBe(true);
      }
    }),
  );
});

test("cards that move together stay on the board and keep their distance", () => {
  const board = boardFor([], VIEW);
  const pair = [
    { id: "a", x: 10, y: 10 },
    { id: "b", x: 200, y: 300 },
  ];
  expect(movedTogether(pair, { x: -50, y: 50 }, board)).toEqual([
    { id: "a", x: 0, y: 26 },
    { id: "b", x: 190, y: 316 },
  ]);
  expect(movedTogether(pair, { x: APART.x, y: 0 }, board)[1]).toEqual({ id: "b", x: 346, y: 300 });
});

test("the view shows nothing beside the board", () => {
  const board = boardFor([], VIEW);
  expect(middleFor({ x: 10, y: 10 }, VIEW, board)).toEqual({ x: 300, y: 200 });
  expect(middleFor({ x: 700, y: 390 }, VIEW, board)).toEqual({ x: 700, y: 200 });
  expect(middleFor({ x: 10, y: 10 }, { width: 2400, height: 800 }, board)).toEqual({
    x: 600,
    y: 200,
  });
});

test("a random spot leaves room for the card and the edge", () => {
  const part = { x: 100, y: 50, ...VIEW };
  expect(randomSpot(part, () => 0, 20)).toEqual({ x: 120, y: 70 });
  expect(randomSpot(part, () => 1, 20)).toEqual({ x: 548, y: 346 });
  // A part that is smaller than a card.
  expect(randomSpot({ x: 0, y: 0, width: 90, height: 60 }, () => 1)).toEqual({ x: 0, y: 0 });
});

test("a card made from another lies near it, on the board and where it is seen if there is room", () => {
  const card = { x: 300, y: 200 };
  expect(spotBeside(card, [card])).toEqual({ x: 300, y: 350 });
  expect(spotBeside(card, [card, { x: 300, y: 350 }])).toEqual({ x: 300, y: 50 });
  // Only the right side can be seen.
  const seen = { x: 280, y: 180, width: 420, height: 140 };
  expect(spotBeside(card, [card], seen)).toEqual({ x: 550, y: 200 });
  expect(spotBeside({ x: 0, y: 0 }, [], { x: 900, y: 900, width: 10, height: 10 })).toEqual({
    x: 0,
    y: 150,
  });
  const crowd = Array.from({ length: 40 }, (_, x) =>
    Array.from({ length: 40 }, (_unused, y) => ({ x: x * 100, y: y * 60 })),
  ).flat();
  const spot = spotBeside(card, crowd);
  expect(crowd).not.toContainEqual(spot);
});

test("a card goes to the first clear place on a side of another one", () => {
  const card = { x: 100, y: 100 };
  expect(spotOnSide(card, "right", [card])).toEqual({ x: 100 + APART.x, y: 100 });
  expect(spotOnSide(card, "above", [card])).toEqual({ x: 100, y: 100 - APART.y });
  expect(spotOnSide(card, "below", [card])).toEqual({ x: 100, y: 100 + APART.y });
  const inTheWay = { x: 100 - APART.x - 20, y: 110 };
  expect(spotOnSide(card, "left", [card, inTheWay])).toEqual({ x: 100 - 3 * APART.x, y: 100 });
});
