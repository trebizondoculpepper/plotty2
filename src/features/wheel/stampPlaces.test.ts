import { expect, test } from "vite-plus/test";
import { usualTag } from "../../model/utilityTags.ts";
import {
  CHAPTER_RING,
  CHAPTERS,
  RING,
  TRACK,
  TRACK_CHAPTERS,
  type Arc,
  type Ring,
} from "./geometry.ts";
import { gripRoom } from "./grip.ts";
import { LINE, ringLabel } from "./labels.ts";
import {
  besideBulb,
  bulbOnBand,
  bulbOnRing,
  bulbOnTrack,
  onRing,
  onTrack,
  roomFor,
  STAMP,
  type StampRow,
} from "./stampPlaces.ts";

const five = (["question", "fix", "keep", "star", "rewrite"] as const).map((kind) => ({
  tag: usualTag(kind, kind),
  words: "",
}));

const DEGREE = Math.PI / 180;
const measure = (words: string) => words.length * 0.55;
/** What a row must keep clear of, on the wheel of the book and on that of a chapter. */
const WHEELS = [
  { ring: RING, grips: [gripRoom(RING, 1, false), gripRoom(RING, 1.3, true)] },
  { ring: CHAPTER_RING, grips: [null] },
];
const labelOf = (title: string, arc: Arc, ring: Ring) => ringLabel(title, arc, measure, ring);
const shape = ({ shown, hidden }: StampRow) => `${shown.length} +${hidden.length}`;

test("stamps stand along the outer edge, anticlockwise from the clockwise end", () => {
  for (const start of [0, 100, 170, 350]) {
    const arc = { start, width: 40 };
    const label = labelOf("Ash", arc, RING);
    const rows = [1, 2, 3, 5].map((many) =>
      onRing(five.slice(0, many), RING, arc, label, gripRoom(RING, 1, false)),
    );
    expect(rows.map(shape)).toEqual(["1 +0", "2 +0", "3 +0", "3 +2"]);
    const angles = [0, 1, 2, 3].map((i) => rows[3].placeOf(i).angle - start);
    expect(angles).toEqual(angles.toSorted((a, b) => b - a));
    expect(angles[0]).toBeGreaterThan(38);
    expect(angles[0]).toBeLessThan(40);
    // The first stands where it stood without the others.
    for (const row of rows) expect(row.placeOf(0)).toEqual(rows[0].placeOf(0));
  }
});

test("with less room fewer show, then only their number, and then nothing", () => {
  const shapes = [40, 22, 17, 12, 9, 6, 3].map((width) => {
    const arc = { start: 10, width };
    return shape(onRing(five, RING, arc, labelOf("Ash", arc, RING), gripRoom(RING, 1, false)));
  });
  expect([...new Set(shapes)]).toEqual(["3 +2", "2 +3", "1 +4", "0 +5", "0 +0"]);
  // One that has room stands there itself, and no number for it.
  const arc = { start: 10, width: 10 };
  const row = (many: number) =>
    onRing(five.slice(0, many), RING, arc, labelOf("Ash", arc, RING), gripRoom(RING, 1, false));
  expect([1, 2].map((many) => shape(row(many)))).toEqual(["1 +0", "0 +2"]);
});

test("no mark covers the title, the room of the grip, another mark or a side of the scene", () => {
  const titles = ["", "Ash", "A stranger arrives at the harbour with a letter for the old captain"];
  for (const { ring, grips } of WHEELS) {
    for (const width of [359, 180, 90, 45, 20, 12, 9, 7, 5, 3, 1]) {
      for (const title of titles) {
        for (const grip of grips) {
          const arc = { start: 300, width };
          const label = labelOf(title, arc, ring);
          const { shown, hidden, placeOf } = onRing(five, ring, arc, label, grip);
          const marks = shown.length + Math.min(hidden.length, 1);
          expect(shown.length + hidden.length).toBe(marks === 0 ? 0 : 5);
          const edge = STAMP + 1;
          for (let i = 0; i < marks; i++) {
            const what = `${title} ${width} ${i}`;
            const { radius, angle } = placeOf(i);
            expect(radius + edge, what).toBeLessThan(ring.outer);
            const [fromStart, toEnd] = [angle - arc.start, arc.start + width - angle];
            for (const side of [fromStart, toEnd]) {
              const away = side >= 90 ? radius : radius * Math.sin(side * DEGREE);
              expect(away, what).toBeGreaterThan(edge);
            }
            const aside = (angle - arc.start - width / 2) * DEGREE;
            const [across, out] = [radius * Math.sin(aside), radius * Math.cos(aside)];
            const high = (label.lines.length * label.size * LINE) / 2;
            const isBeyond = out < ring.outer - 8 - label.length - edge;
            if (label.lines.length > 0 && label.lines[0] !== "" && !isBeyond) {
              expect(across - edge, what).toBeGreaterThanOrEqual(high);
            }
            if (grip) {
              const apart = Math.hypot(across, out - grip.radius);
              expect(apart, what).toBeGreaterThanOrEqual(grip.reach + edge);
            }
            if (i > 0) {
              const step = 2 * radius * Math.sin(((placeOf(i - 1).angle - angle) / 2) * DEGREE);
              expect(step, what).toBeCloseTo(2 * edge);
            }
          }
        }
      }
    }
  }
});

test("on the track they stand side by side in the middle, from left to right", () => {
  const [above, below] = [0, 180].map(
    (start) => onTrack(five.slice(0, 3), { start, width: 14 }).placeOf,
  );
  expect([above(1).angle, below(1).angle]).toEqual([7, 187]);
  expect(above(0).angle).toBeLessThan(above(2).angle);
  expect(below(0).angle).toBeGreaterThan(below(2).angle);
  expect(above(0).radius - STAMP).toBeGreaterThan(TRACK.inner);
});

test("a bulb is next to the hub, and farther out in a narrow scene, where it covers no other", () => {
  const wide = { start: 80, width: 20 };
  const near = bulbOnRing(RING, wide);
  expect(near).toEqual({ radius: RING.inner + STAMP + 4, angle: 90, size: STAMP });
  expect(roomFor(RING, null)).toEqual(RING);
  for (const ring of [RING, CHAPTER_RING]) {
    // The narrowest is what 98 scenes have beside two with a goal of many words.
    for (const width of [359, 45, 9, 3.6, 1.8, 0.896, 0.3]) {
      const bulb = bulbOnRing(ring, { start: 0, width });
      const room = 2 * bulb.radius * Math.sin(((Math.min(width, 90) / 2) * Math.PI) / 180);
      expect(room, `${width}`).toBeGreaterThan(2 * bulb.size);
      if (ring === RING && width >= 3.6) expect(bulb.size).toBe(STAMP);
      const title = roomFor(ring, bulb);
      expect(title.outer - title.inner, `${width}`).toBeGreaterThan(40);
      // The stamps are at the other end.
      expect(bulb.radius + bulb.size, `${width}`).toBeLessThan(ring.outer - 2 * STAMP - 4);
    }
  }
});

test("on the track a bulb is at the end that has no grip", () => {
  const { angle } = bulbOnTrack([], { start: 40, width: 14 });
  expect(angle).toBeGreaterThan(50);
  expect(angle).toBeLessThan(54);
  // A narrow one is within its scene, and the title beside it.
  for (const width of [0.5, 1, 3, 14]) {
    const arc = { start: 40, width };
    const bulb = bulbOnTrack([], arc);
    const aside = (bulb.size / bulb.radius) * (180 / Math.PI);
    expect(bulb.angle + aside, `${width}`).toBeLessThanOrEqual(40 + width);
    expect(bulb.angle - aside, `${width}`).toBeGreaterThanOrEqual(40);
    const title = besideBulb(arc, bulb);
    expect(title.start + title.width).toBeLessThanOrEqual(Math.max(40, bulb.angle - aside) + 1e-9);
  }
});

test("on the track a bulb never covers a stamp", () => {
  for (const width of [1, 3, 5, 8, 14, 60]) {
    for (const many of [1, 2, 3, 5]) {
      const stamps = five.slice(0, many);
      const arc = { start: 40, width };
      const bulb = bulbOnTrack(stamps, arc);
      const { placeOf: place } = onTrack(stamps, arc);
      for (let i = 0; i < Math.min(many, 4); i++) {
        const { radius, angle } = place(i);
        const x = bulb.radius * Math.sin((bulb.angle - angle) * DEGREE);
        const y = bulb.radius * Math.cos((bulb.angle - angle) * DEGREE) - radius;
        expect(Math.hypot(x, y), `${many} on ${width}`).toBeGreaterThanOrEqual(STAMP + bulb.size);
      }
    }
  }
});

test("in the band of chapters a bulb is within its chapter, and the title beside it", () => {
  for (const band of [CHAPTERS, TRACK_CHAPTERS]) {
    for (const width of [0.3, 1.5, 3, 10, 90, 359]) {
      const arc = { start: 40, width };
      const bulb = bulbOnBand(band, arc);
      const aside = (bulb.size / bulb.radius) * (180 / Math.PI);
      expect(bulb.angle - aside, `${width}`).toBeGreaterThanOrEqual(40);
      expect(bulb.angle + aside, `${width}`).toBeLessThanOrEqual(40 + width);
      expect(bulb.size).toBeLessThan((band.outer - band.inner) / 2);
      const title = besideBulb(arc, bulb);
      expect(title.start + title.width).toBeLessThanOrEqual(
        Math.max(40, bulb.angle - aside) + 1e-9,
      );
    }
  }
});
