import type { Measure } from "../../ui/measure.ts";
import { CHAPTERS, middleOf, RING, TRACK, type Arc, type Band, type Ring } from "./geometry.ts";

/** From one line to the next, as a share of the size of the letters. */
export const LINE = 1.2;
/** Between words and the edge of what they stand in. */
const PADDING = 8;
const MOST_LINES = 6;
const MOST_ON_TRACK = 2;

export interface Label {
  readonly size: number;
  /** None when there is no room even for "…". */
  readonly lines: readonly string[];
  /** The room that each line has. */
  readonly length: number;
}

/** The words of a scene in the ring. They run along the radius, against its outer edge. */
export function ringLabel(
  title: string,
  { width }: Arc,
  measure: Measure,
  ring: Ring = RING,
): Label {
  return fit(
    title,
    measure,
    MOST_LINES,
    (size, lines) => {
      // Near the hub a wedge is narrow. The block of lines begins where it is high enough.
      const half = Math.min(width / 2, 89) * (Math.PI / 180);
      const needed = (lines * size * LINE) / 2 / Math.tan(half);
      return ring.outer - PADDING - Math.max(ring.inner + PADDING, needed);
    },
    ring,
  );
}

/** The words of a scene on the outer track, which run along the circle. */
export function trackLabel(
  title: string,
  { width }: Arc,
  measure: Measure,
  band: Band = TRACK,
): Label {
  const length = middleOf(band) * width * (Math.PI / 180) - 2 * PADDING;
  const isWhole = band.outer === TRACK.outer;
  return fit(title, measure, isWhole ? MOST_ON_TRACK : 1, () => length);
}

/** The title of a chapter, which runs along its band. */
export function chapterLabel(
  title: string,
  { width }: Arc,
  measure: Measure,
  band: Band = CHAPTERS,
): Label {
  const length = middleOf(band) * width * (Math.PI / 180) - 2 * PADDING;
  return fit(title, measure, 1, () => length, { ...RING, largest: band === CHAPTERS ? 14 : 12 });
}

/** A word of the hub, on one line. */
export function hubLabel(word: string, largest: number, room: number, measure: Measure): Label {
  return fit(word, measure, 1, () => room, { ...RING, largest });
}

/** Words in the middle of the hub, on a few lines. */
export function centerLabel(
  words: string,
  {
    largest,
    room,
    most,
  }: { readonly largest: number; readonly room: number | Room; readonly most: number },
  measure: Measure,
): Label {
  const roomFor = typeof room === "number" ? () => room : room;
  return fit(words, measure, most, roomFor, { ...RING, largest });
}

/** How wide the lines can be, for so many of them in letters of this size. */
type Room = (size: number, lines: number) => number;

/**
 * The room for level lines around the middle of a part of a ring. The part lies at an angle, in
 * degrees from the top. No corner of the lines comes nearer than the margin to one of its two
 * straight sides, or to the inner or the outer circle.
 */
export function partRoom(
  { inner, outer }: { readonly inner: number; readonly outer: number },
  {
    radius,
    middle,
    width,
  }: { readonly radius: number; readonly middle: number; readonly width: number },
  margin: number,
): Room {
  const inRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const x = radius * Math.abs(Math.sin(inRadians(middle)));
  const y = radius * Math.abs(Math.cos(inRadians(middle)));
  const toSide = radius * Math.sin(inRadians(width / 2)) - margin;
  const sides = [middle - width / 2, middle + width / 2].map(inRadians);
  return (size, lines) => {
    const height = (size * LINE * lines) / 2;
    const besideSides = sides.map(
      (side) =>
        (toSide - height * Math.abs(Math.sin(side))) / Math.max(Math.abs(Math.cos(side)), 1e-6),
    );
    // The corner farthest out, and what lies nearest to the middle.
    const within = Math.sqrt(Math.max(0, (outer - margin) ** 2 - (y + height) ** 2)) - x;
    const nearest = Math.max(0, y - height);
    const beyond =
      nearest >= inner + margin ? Infinity : x - Math.sqrt((inner + margin) ** 2 - nearest ** 2);
    return Math.max(0, 2 * Math.min(...besideSides, within, beyond));
  };
}

interface PartRing {
  readonly band: { readonly inner: number; readonly outer: number };
  /** Where the middle of the words is, unless they need another place. */
  readonly radius: number;
  /** How far they can move from there, in and out. */
  readonly reach: number;
  readonly margin: number;
  readonly largest: number;
  readonly smallest: number;
  /** The most lines for a name. */
  readonly lines: number;
}

export interface PartLabel {
  readonly lines: readonly string[];
  readonly radius: number;
}

/**
 * Level names in the equal parts of a ring, all in letters of one size: the largest in which every
 * name is whole. A name moves along its part when it has too little room in the middle.
 */
export function partLabels(
  names: readonly string[],
  turn: number,
  ring: PartRing,
  measure: Measure,
): { readonly size: number; readonly labels: readonly PartLabel[] } {
  const width = 360 / names.length;
  const roomAt = (i: number, radius: number) =>
    partRoom(ring.band, { radius, middle: (i + 0.5) * width + turn, width }, ring.margin);
  const places = [ring.radius];
  for (let by = 2; by <= ring.reach; by += 2) places.push(ring.radius + by, ring.radius - by);

  function whole(name: string, i: number, size: number): PartLabel | null {
    for (const radius of places) {
      const room = roomAt(i, radius);
      for (let count = 1; count <= ring.lines; count++) {
        const lines = wrap(name.split(" "), room(size, count) / size, measure);
        if (lines && lines.length <= count) return { lines, radius };
      }
    }
    return null;
  }

  for (let size = ring.largest; size >= ring.smallest; size--) {
    const labels: PartLabel[] = [];
    for (const [i, name] of names.entries()) {
      const label = whole(name, i, size);
      if (!label) break;
      labels.push(label);
    }
    if (labels.length === names.length) return { size, labels };
  }
  const size = ring.smallest;
  const labels = names.map(
    (name, i) =>
      whole(name, i, size) ?? {
        lines: fit(name, measure, ring.lines, roomAt(i, ring.radius), {
          largest: size,
          smallest: size,
        }).lines,
        radius: ring.radius,
      },
  );
  return { size, labels };
}

/** The largest letters in which a title fits, in as few lines as it needs. Else it is cut short. */
function fit(
  title: string,
  measure: Measure,
  mostLines: number,
  room: (size: number, lines: number) => number,
  { largest, smallest }: Pick<Ring, "largest" | "smallest"> = RING,
): Label {
  const words = title.trim().split(/\s+/);
  for (let size = largest; size >= smallest; size--) {
    for (let count = 1; count <= mostLines; count++) {
      const length = room(size, count);
      const lines = wrap(words, length / size, measure);
      if (lines && lines.length <= count) return { size, lines, length };
    }
  }
  let best: Label = { size: smallest, lines: [], length: 0 };
  let most = 0;
  for (let count = 1; count <= mostLines; count++) {
    const length = room(smallest, count);
    const lines = cut(words, length / smallest, count, measure);
    const shown = lines.join("").length;
    if (shown > most) {
      best = { size: smallest, lines, length };
      most = shown;
    }
  }
  return best;
}

/** The words in lines, or null if one of them is wider than a line. */
function wrap(words: readonly string[], room: number, measure: Measure): string[] | null {
  const lines: string[] = [];
  for (const word of words) {
    if (measure(word) > room) return null;
    const longer = `${lines.at(-1) ?? ""} ${word}`;
    if (lines.length > 0 && measure(longer) <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** As much of the words as so many lines hold, with "…" at the end. */
function cut(words: readonly string[], room: number, count: number, measure: Measure): string[] {
  const lines: string[] = [];
  let rest = words;
  while (lines.length < count - 1 && rest.length > 0) {
    let taken = 0;
    while (taken < rest.length && measure(rest.slice(0, taken + 1).join(" ")) <= room) taken++;
    // A word that is too wide ends the label, so that no word is broken in the middle of it.
    if (taken === 0) break;
    lines.push(rest.slice(0, taken).join(" "));
    rest = rest.slice(taken);
  }
  let last = "";
  for (const { segment } of new Intl.Segmenter("en").segment(rest.join(" "))) {
    if (measure(`${last}${segment}…`) > room) break;
    last += segment;
  }
  if (last === "" && lines.length === 0) return [];
  // Without room for a letter, the line before says that there is more.
  if (last === "") return [...lines.slice(0, -1), `${lines[lines.length - 1]}…`];
  return [...lines, `${last.trimEnd()}…`];
}
