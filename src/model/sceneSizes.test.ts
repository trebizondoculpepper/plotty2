import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { hasSizes, SCENE_SIZES, shareOut, writtenWords } from "./sceneSizes.ts";
import { addScene, newStory, type Scene } from "./story.ts";

const [blank] = done(addScene(newStory(), null)).story.scenes;
const scenes = (...changes: readonly Partial<Scene>[]): Scene[] =>
  changes.map((change, i) => ({ ...blank, id: `s${i}`, ...change }));
const targets = (...words: readonly (number | null)[]) =>
  scenes(...words.map((target) => ({ target })));

test("equal is equal, whatever the scenes are like", () => {
  const all = scenes({ importance: 4 }, { target: 9000, angle: null }, { text: "<p>One two</p>" });
  expect(shareOut(all, "equal", 360)).toEqual([120, 120, 120]);
});

test("importance counts as it is, so a pivotal scene is four times as wide as a minor one", () => {
  const all = scenes({ importance: 1 }, { importance: 2 }, { importance: 3 }, { importance: 4 });
  expect(shareOut(all, "importance", 360)).toEqual([36, 72, 108, 144]);
  const many = scenes(...Array.from({ length: 30 }, () => ({ importance: 4 as const })), {
    importance: 1,
  });
  // Nothing is made wider than it should be.
  const widths = shareOut(many, "importance", 360);
  expect(widths[0] / widths[30]).toBeCloseTo(4, 9);
});

test("words count in proportion, and nothing is narrower than a quarter of its equal part", () => {
  expect(shareOut(targets(1000, 3000), "target", 360)).toEqual([90, 270]);
  // Two get 30 degrees, and the others share the remaining 300.
  const four = targets(1000, null, 2000, 0);
  expect(shareOut(four, "target", 360)).toEqual([105, 22.5, 210, 22.5]);
  // A scene of a few words isn't narrower than one without any.
  expect(shareOut(targets(5, null, 9995), "target", 360)).toEqual([30, 30, 300]);
});

test("a scene that becomes too narrow only because of others gets the least width too", () => {
  // Alone, 55 of 1000 is 19.8 degrees, above the least of 18. Beside three without any it isn't.
  const widths = shareOut(targets(55, null, null, null, 945), "target", 360);
  expect(widths[0]).toBe(18);
  expect(widths[4]).toBe(288);
});

test("without any words all are equal", () => {
  expect(shareOut(targets(null, 0, null), "target", 360)).toEqual([120, 120, 120]);
  expect(shareOut(targets(500, 100), "actual", 360)).toEqual([180, 180]);
  expect(shareOut([], "actual", 360)).toEqual([]);
  expect(hasSizes(targets(null, 0), "target")).toBe(false);
  expect(hasSizes(targets(null, 1), "target")).toBe(true);
});

test("only the text of the scene itself counts as written", () => {
  const [scene] = scenes({ text: "<p>One two</p><p>three</p>", precis: "<p>No</p>", notes: "no" });
  expect(writtenWords(scene)).toBe(3);
  expect(writtenWords(scene)).toBe(3);
  expect(writtenWords({ ...scene, text: "<p>One</p>" })).toBe(1);
});

test("any scenes share the whole width, the larger never narrower than the smaller", () => {
  const word = fc.option(fc.nat(1_000_000));
  return fc.assert(
    fc.property(fc.array(word, { minLength: 1, maxLength: 60 }), (words) => {
      const all = targets(...words);
      for (const size of SCENE_SIZES) {
        const widths = shareOut(all, size, 270);
        expect(widths.reduce((sum, width) => sum + width, 0)).toBeCloseTo(270, 6);
        expect(Math.min(...widths)).toBeGreaterThanOrEqual((270 / all.length / 4) * (1 - 1e-9));
      }
      const widths = shareOut(all, "target", 270);
      for (const [i, one] of words.entries()) {
        for (const [j, other] of words.entries()) {
          if ((one ?? 0) > (other ?? 0)) {
            expect(widths[i]).toBeGreaterThanOrEqual(widths[j] - 1e-9);
          }
        }
      }
    }),
  );
});
