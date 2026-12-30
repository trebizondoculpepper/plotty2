import type { Scene } from "./story.ts";

/** Which angle the middle of each unplaced scene has on the outer track, in degrees clockwise from the start of the story. */
export type Middles = ReadonlyMap<string, number>;

/** How wide a scene on the track is, unless there are too many. */
const SLOT = 14;
/** What the scenes take together at most, so that there is always room to see where they end. */
const MOST = 340;
/** Angles that are nearer to each other than this are the same, in degrees. */
export const CRUMB = 0.05;

/** How much of the track each of so many scenes gets. */
function slotFor(count: number): number {
  return Math.min(SLOT, MOST / count);
}

/** The same direction, from 0 up to 360, without the crumbs of a calculation. */
export function toAngle(degrees: number): number {
  const rest = (Math.round(degrees * 100) / 100) % 360;
  return rest < 0 ? rest + 360 : rest;
}

/**
 * Where unplaced scenes stand. Those that never got an angle, as in an older story, follow the
 * others, one after the other from the top.
 */
export function middlesOf(unplaced: readonly Pick<Scene, "id" | "angle">[]): Middles {
  const slot = slotFor(unplaced.length);
  if (unplaced.every(({ angle }) => angle === null)) return inARow(unplaced, slot);
  const known: Middles = new Map(
    unplaced.flatMap(({ id, angle }) => (angle === null ? [] : [[id, angle]])),
  );
  return unplaced
    .filter(({ angle }) => angle === null)
    .reduce((now, { id }) => withRoom(now, id, nextFree(now, slot), slot), known);
}

/** The same as below for an older story, which can have hundreds of them, but in one go. */
function inARow(unplaced: readonly Pick<Scene, "id">[], slot: number): Middles {
  let next = slot / 2;
  return new Map(
    unplaced.map(({ id }) => {
      const middle = toAngle(next);
      next = middle + slot;
      return [id, middle];
    }),
  );
}

/** Puts scenes one after the other from an angle. The others move no further than they must. */
export function putAt(middles: Middles, ids: readonly string[], angle: number): Middles {
  const slot = slotFor(middles.size + ids.length);
  return ids.reduce((now, id, i) => {
    const before = now.get(ids[i - 1]);
    return withRoom(now, id, before === undefined ? angle : before + slot, slot);
  }, middles);
}

/** Puts scenes right before another one, or right after it. */
export function putBeside(
  middles: Middles,
  ids: readonly string[],
  beside: string,
  side: "before" | "after",
): Middles {
  const middle = middles.get(beside);
  if (middle === undefined) return putAtEnd(middles, ids);
  const way = side === "before" ? -1 : 1;
  const slot = slotFor(middles.size + ids.length);
  return putAt(middles, ids, middle + way * stepFrom(middles, middle, way, slot));
}

/** Puts scenes after all others, or where there is most room. */
export function putAtEnd(middles: Middles, ids: readonly string[]): Middles {
  const slot = slotFor(middles.size + ids.length);
  return ids.reduce((now, id) => withRoom(now, id, nextFree(now, slot), slot), middles);
}

/** Where the next scene goes that nobody chose a place for. */
export function nextAngle(middles: Middles): number {
  return toAngle(nextFree(middles, slotFor(middles.size + 1)));
}

/** How wide each scene is drawn: a whole slot, or less so that it doesn't cover the next one. */
export function widthsOf(middles: Middles): ReadonlyMap<string, number> {
  const slot = slotFor(middles.size);
  const all = inOrder(middles);
  return new Map(
    all.map(([id, middle], i) => {
      const gaps = [all.at(i - 1), all[(i + 1) % all.length]].map((other) =>
        other && other[0] !== id ? apart(other[1], middle) : slot,
      );
      return [id, Math.min(slot, ...gaps)];
    }),
  );
}

/** A slot further along, or half way to the next scene where that is nearer. */
function stepFrom(middles: Middles, middle: number, way: 1 | -1, slot: number): number {
  const steps = [...middles.values()]
    .map((other) => (way * (other - middle) + 720) % 360)
    .filter((step) => step > 0);
  const free = Math.min(360, ...steps);
  return free >= 2 * slot ? slot : free / 2;
}

function nextFree(middles: Middles, slot: number): number {
  const all = inOrder(middles).map(([, middle]) => middle);
  const [first] = all;
  const last = all.at(-1);
  if (first === undefined || last === undefined) return slot / 2;
  const isFree = last + 1.5 * slot <= 360 && first + 360 - last >= 2 * slot;
  if (isFree) return last + slot;
  const gaps = all.map((middle, i) => ({
    middle,
    width: (all[i + 1] ?? first + 360) - middle,
  }));
  const widest = gaps.reduce((best, gap) => (gap.width > best.width ? gap : best));
  return widest.middle + widest.width / 2;
}

/**
 * Puts a scene exactly at an angle. What it would cover moves aside, and so does what those would
 * cover. Scenes that were closer together than a slot stay that close.
 */
function withRoom(middles: Middles, id: string, angle: number, slot: number): Middles {
  const at = toAngle(angle);
  const others = inOrder(middles)
    .map(([other, middle]) => ({ other, from: (middle - at + 360) % 360 }))
    // A crumb of a degree before it is the same place, and moves on with the clock.
    .map(({ other, from }) => ({ other, from: from > 360 - CRUMB ? 0 : from }))
    .sort((a, b) => a.from - b.from);
  // From the new one all the way round. The half that is nearer from the other side makes room there.
  const nearer = others.findIndex(({ from }) => from >= 180);
  const half = nearer < 0 ? others.length : nearer;
  const clockwise = spread(
    others.slice(0, half).map(({ from }) => from),
    slot,
  );
  const back = spread(
    others
      .slice(half)
      .map(({ from }) => 360 - from)
      .toReversed(),
    slot,
  ).toReversed();
  const wanted = [...clockwise, ...back.map((from) => 360 - from)];
  const room = settle(
    wanted,
    others.map(({ from }) => from),
    slot,
  );
  return new Map([
    ...others.map(({ other }, i) => [other, toAngle(at + room[i])] as const),
    [id, at],
  ]);
}

/** Distances from 0 that go up, each far enough from the one before. */
function spread(distances: readonly number[], slot: number): readonly number[] {
  let end = 0;
  return distances.map((distance, i) => {
    const own = i === 0 ? slot : Math.min(slot, distance - distances[i - 1]);
    end = Math.max(distance, end + own);
    return end;
  });
}

/** Where both halves met on the far side, the ones there share what is left of the circle. */
function settle(
  wanted: readonly number[],
  before: readonly number[],
  slot: number,
): readonly number[] {
  const gapTo = (i: number) =>
    i === 0 || i === before.length ? slot : Math.min(slot, before[i] - before[i - 1]);
  const up: number[] = [];
  wanted.forEach((distance, i) => up.push(Math.max(distance, (up[i - 1] ?? 0) + gapTo(i))));
  const down: number[] = [];
  up.toReversed().forEach((distance, k) => {
    const i = up.length - 1 - k;
    down.push(Math.min(distance, (down[k - 1] ?? 360) - gapTo(i + 1)));
  });
  return down.toReversed();
}

function inOrder(middles: Middles): (readonly [string, number])[] {
  return [...middles].sort(([, a], [, b]) => a - b);
}

/** How far two angles are from each other, the short way round. */
function apart(one: number, other: number): number {
  const way = Math.abs(one - other) % 360;
  return Math.min(way, 360 - way);
}
