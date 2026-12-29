import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { besidePointer, besideScenes, type Card } from "./previewPlaces.ts";

const size = { width: 200, height: 100 };
const view = { width: 1000, height: 800 };

test("beside the pointer, away from the middle of the wheel", () => {
  const at = { x: 500, y: 400 };
  expect(besidePointer(at, { x: 1, y: 1 }, size, view)).toEqual({ x: 512, y: 412 });
  expect(besidePointer(at, { x: -1, y: -1 }, size, view)).toEqual({ x: 288, y: 288 });
  // Without room there it goes to the other side.
  expect(besidePointer({ x: 500, y: 60 }, { x: 1, y: -1 }, size, view)).toEqual({ x: 512, y: 72 });
  expect(besidePointer({ x: 990, y: 790 }, { x: 1, y: 1 }, size, view)).toEqual({ x: 788, y: 678 });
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
