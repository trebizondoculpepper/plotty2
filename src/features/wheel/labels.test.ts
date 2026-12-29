import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { CHAPTER_RING } from "./geometry.ts";
import { ringLabel, trackLabel, type Label } from "./labels.ts";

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
  expect(trackLabel(title, arc(14), measure)).toMatchObject({
    size: 8,
    lines: ["The fairy godmother turns", "a pumpkin into a coach"],
  });
  expect(trackLabel(title, arc(10), measure).lines).toEqual(["The fairy", "godmother turns…"]);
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
