import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { CHAPTER_RING } from "./geometry.ts";
import { GUIDES } from "../../guides.ts";
import { ringLabel, trackLabel, type Label, LINE, partLabels, partRoom } from "./labels.ts";

/** Every letter is half as wide as it is high. */
const measure = (text: string) => text.length / 2;
const arc = (width: number) => ({ start: 0, width });

test("a short title is large and on one line", () => {
  expect(ringLabel("The Ball", arc(45), measure)).toMatchObject({ size: 12, lines: ["The Ball"] });
  expect(trackLabel("The Ball", arc(14), measure)).toMatchObject({ size: 12, lines: ["The Ball"] });
});

test("a wheel that is drawn smaller has larger letters", () => {
  expect(ringLabel("The Ball", arc(45), measure, CHAPTER_RING)).toMatchObject({
    size: 16,
    lines: ["The Ball"],
  });
});

test("a longer one is wrapped, and then made smaller", () => {
  const title = "The fairy godmother turns a pumpkin into a coach for Cinderella";
  const wrapped = ringLabel(title, arc(45), measure);
  expect(wrapped.size).toBe(12);
  expect(wrapped.lines.join(" ")).toBe(title);
  expect(wrapped.lines).toHaveLength(2);
  const small = ringLabel(title, arc(4), measure);
  expect(small.size).toBeLessThan(12);
  expect(small.lines.join(" ")).toBe(title);
});

test("what doesn't fit even then is cut, and without any room nothing shows", () => {
  const title = "The fairy godmother turns a pumpkin into a coach";
  expect(trackLabel(title, arc(13.6), measure)).toMatchObject({
    size: 8,
    lines: ["The fairy godmother turns", "a pumpkin into a coach"],
  });
  expect(trackLabel(title, arc(9.7), measure).lines).toEqual(["The fairy", "godmother turns…"]);
  expect(trackLabel("Unpronounceablenesses", arc(8), measure).lines).toEqual(["Unpronouncea…"]);
  expect(trackLabel(title, arc(1), measure).lines).toEqual([]);
  expect(ringLabel(title, arc(0.5), measure).lines).toEqual([]);
});

test("no line is wider than its room, and nothing is lost without a sign of it", () => {
  const fits = ({ lines, size, length }: Label, title: string) => {
    for (const line of lines) expect(measure(line) * size).toBeLessThanOrEqual(length + size);
    const words = title.trim().split(/\s+/).join(" ");
    if (lines.length > 0 && !lines.at(-1)?.endsWith("…")) expect(lines.join(" ")).toBe(words);
  };
  return fc.assert(
    fc.property(
      fc.lorem({ maxCount: 12 }),
      fc.double({ min: 0.2, max: 358.5, noNaN: true }),
      (title, width) => {
        fits(ringLabel(title, arc(width), measure), title);
        fits(trackLabel(title, arc(width), measure), title);
      },
    ),
  );
});

test("level lines keep within their part of a ring, wherever it lies", () => {
  const ring = { inner: 72, outer: 153 };
  const at = (middle: number, width: number) => partRoom(ring, { radius: 120, middle, width }, 1);
  expect(at(180, 24)(10, 1)).toBeCloseTo(at(0, 24)(10, 1));
  expect(at(45, 24)(10, 2)).toBeLessThan(at(45, 24)(10, 1));
  expect(at(90, 2)(40, 3)).toBe(0);
  return fc.assert(
    fc.property(
      fc.double({ min: 0, max: 360, noNaN: true }),
      fc.integer({ min: 9, max: 20 }),
      fc.integer({ min: 1, max: 3 }),
      (middle, count, lines) => {
        const [half, high] = [at(middle, 360 / count)(8, lines) / 2, (8 * LINE * lines) / 2];
        if (half === 0) return;
        const angle = (middle * Math.PI) / 180;
        const [x, y] = [120 * Math.sin(angle), -120 * Math.cos(angle)];
        // Points all along the edge of the lines, and not only the corners.
        for (let i = -10; i <= 10; i++) {
          for (const [dx, dy] of [
            [(half * i) / 10, high],
            [(half * i) / 10, -high],
            [half, (high * i) / 10],
            [-half, (high * i) / 10],
          ]) {
            const from = Math.hypot(x + dx, y + dy);
            expect(from).toBeGreaterThan(72);
            expect(from).toBeLessThan(153);
            const turned = Math.atan2(x + dx, -(y + dy)) - angle;
            expect(Math.cos(turned)).toBeGreaterThan(Math.cos(Math.PI / count));
          }
        }
      },
    ),
  );
});

const ring = {
  ...{ band: { inner: 72, outer: 153 }, radius: 120, reach: 20, margin: 1 },
  ...{ largest: 11, smallest: 8, lines: 3 },
};

test("the stages of every guide are whole at every angle, also in wide letters", () => {
  const wide = (text: string) => text.length * 0.605;
  for (const guide of Object.values(GUIDES)) {
    const names = guide.stages.map(({ name }) => name);
    if (names.length <= 8) continue;
    for (let turn = 0; turn < 360; turn++) {
      const { size, labels } = partLabels(names, turn, ring, wide);
      expect(size).toBeGreaterThanOrEqual(8);
      expect(labels.map(({ lines }) => lines.join(" "))).toEqual(names);
      for (const { radius } of labels) expect(Math.abs(radius - 120)).toBeLessThanOrEqual(20);
    }
  }
});

test("a name that fits nowhere in its part is cut in the middle of it", () => {
  const names = Array.from({ length: 12 }, () => "Unpronounceablenesses");
  const { size, labels } = partLabels(names, 0, ring, measure);
  expect(size).toBe(8);
  expect(labels[0].radius).toBe(120);
  expect(labels[0].lines[0]).toMatch(/^Unpro.*…$/);
});
