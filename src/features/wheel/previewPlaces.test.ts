import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { beside, besideScenes, nearestFree, wayTo, type Box, type Card } from "./previewPlaces.ts";

const size = { width: 200, height: 100 };
const none = { width: 0, height: 0 };
const view = { width: 1000, height: 800 };

test("beside the pointer, away from the middle of the wheel", () => {
  const at = { x: 500, y: 400 };
  expect(beside({ ...at, ...none }, { x: 1, y: 1 }, size, view)).toEqual({ x: 512, y: 412 });
  expect(beside({ ...at, ...none }, { x: -1, y: -1 }, size, view)).toEqual({ x: 288, y: 288 });
  // Without room there it goes to the other side.
  expect(beside({ x: 500, y: 60, ...none }, { x: 1, y: -1 }, size, view)).toEqual({
    x: 512,
    y: 72,
  });
  expect(beside({ x: 990, y: 790, ...none }, { x: 1, y: 1 }, size, view)).toEqual({
    x: 788,
    y: 678,
  });
});

test("beside a grip, outside all of it", () => {
  const grip = { x: 488, y: 388, width: 24, height: 24 };
  expect(beside(grip, { x: 1, y: 1 }, size, view)).toEqual({ x: 524, y: 424 });
  expect(beside(grip, { x: -1, y: -1 }, size, view)).toEqual({ x: 276, y: 276 });
});

test("kept details go to the nearest place that covers no grip, above or below it", () => {
  const card = { ...size, at: { x: 500, y: 300 }, out: { x: 1, y: 0 }, below: null };
  const grip = (y: number) => ({ x: 600, y, width: 24, height: 24 });
  expect(besideScenes([card], 1000, [grip(330)])).toEqual([{ x: 512, y: 218 }]);
  expect(besideScenes([card], 1000, [grip(250)])).toEqual([{ x: 512, y: 286 }]);
  // Not above the top of the view.
  expect(besideScenes([card], 1000, [grip(330)], 230)).toEqual([{ x: 512, y: 366 }]);
  expect(besideScenes([card], 1000, [{ ...grip(280), x: 800 }])).toEqual([{ x: 512, y: 250 }]);
});

test("outside the wheel, or below it where the page is narrow", () => {
  const card = { ...size, at: { x: 500, y: 300 }, out: { x: 1, y: 0 }, below: 700 };
  expect(besideScenes([card], 1000)).toEqual([{ x: 512, y: 250 }]);
  expect(besideScenes([card], 650)).toEqual([{ x: 438, y: 250 }]);
  expect(besideScenes([card], 500)).toEqual([{ x: 288, y: 712 }]);
  expect(besideScenes([{ ...card, below: null }], 500)).toEqual([{ x: 288, y: 250 }]);
  expect(besideScenes([card, card], 1000)).toEqual([
    { x: 512, y: 250 },
    { x: 512, y: 362 },
  ]);
});

test("cards never cover each other, and are inside the page", async () => {
  const card: fc.Arbitrary<Card> = fc
    .record({
      width: fc.integer({ min: 50, max: 280 }),
      height: fc.integer({ min: 20, max: 200 }),
      angle: fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
      below: fc.constantFrom(null, 640),
    })
    .map(({ angle, ...rest }) => {
      const out = { x: Math.sin(angle), y: -Math.cos(angle) };
      return { ...rest, out, at: { x: 300 + 280 * out.x, y: 320 + 280 * out.y } };
    });
  await fc.assert(
    fc.property(
      fc.array(card, { maxLength: 12 }),
      fc.integer({ min: 304, max: 1400 }),
      (cards, width) => {
        const places = besideScenes(cards, width);
        expect(places).toHaveLength(cards.length);
        places.forEach(({ x, y }, i) => {
          expect(x).toBeGreaterThanOrEqual(12);
          expect(x + cards[i].width).toBeLessThanOrEqual(width - 12);
          for (let j = 0; j < i; j++) {
            const other = places[j];
            const isApart =
              x >= other.x + cards[j].width ||
              other.x >= x + cards[i].width ||
              y >= other.y + cards[j].height ||
              other.y >= y + cards[i].height;
            expect(isApart).toBe(true);
          }
        });
      },
    ),
  );
});

const isApart = (one: Box, other: Box) =>
  one.x >= other.x + other.width + 11.9 ||
  other.x >= one.x + one.width + 11.9 ||
  one.y >= other.y + other.height + 11.9 ||
  other.y >= one.y + one.height + 11.9;

test("wherever the grips are, details in the window cover none, and leave the way to theirs free", async () => {
  const within = (most: number) => fc.integer({ min: 0, max: most });
  const grip = fc.record({ x: within(960), y: within(760) });
  await fc.assert(
    fc.property(
      fc.array(grip, { minLength: 1, maxLength: 20 }),
      fc.record({ x: within(1000), y: within(800) }),
      fc.double({ min: 0, max: 2 * Math.PI, noNaN: true }),
      (corners, pointer, angle) => {
        const grips = corners.map((corner) => ({ ...corner, width: 44, height: 44 }));
        const [own] = grips;
        const taken = [...grips, ...wayTo(pointer, { x: own.x + 22, y: own.y + 22 })];
        const wanted = beside(own, { x: Math.sin(angle), y: -Math.cos(angle) }, size, view);
        const place = nearestFree(wanted, size, taken, view);
        if (place === null) return;
        expect(taken.every((box) => isApart(box, { ...place, ...size }))).toBe(true);
        expect(place.x).toBeGreaterThanOrEqual(12);
        expect(place.y).toBeGreaterThanOrEqual(12);
        expect(place.x + size.width).toBeLessThanOrEqual(988);
        expect(place.y + size.height).toBeLessThanOrEqual(788);
      },
    ),
  );
});

test("at every edge and corner of the window there is a place beside a grip", () => {
  for (const x of [0, 480, 976])
    for (const y of [0, 380, 776])
      for (const out of [-1, 1]) {
        const grip = { x, y, width: 24, height: 24 };
        const wanted = beside(grip, { x: out, y: -out }, size, view);
        const place = nearestFree(wanted, size, [grip], view);
        expect(place && isApart(grip, { ...place, ...size })).toBe(true);
      }
});

test("without any room there is no place", () => {
  const all = { x: 0, y: 0, ...view };
  expect(nearestFree({ x: 12, y: 12 }, size, [all], view)).toBeNull();
  expect(nearestFree({ x: 12, y: 12 }, size, [], { width: 1000, height: 90 })).toBeNull();
  expect(nearestFree({ x: 12, y: 12 }, size, [all], { ...view, height: Infinity })).toEqual({
    x: 12,
    y: 812,
  });
});
