/** Where the details of a scene stand, in pixels of the window. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Card extends Size {
  /** A point at the edge of the wheel. */
  readonly at: Point;
  /** From the middle of the wheel to there, with a length of 1. */
  readonly out: Point;
  /** Where the wheel ends, if there is room below it for a card that has none beside it. */
  readonly below: number | null;
}

/** How far a card stays from the pointer, the wheel, the sides of the page and other cards. */
const GAP = 12;
/** Where a card takes more than this part of the page, it would cover too much of the wheel. */
const NARROW = 3;

/**
 * A part of the window that nothing may cover. Floating UI places one thing beside another, and has
 * no way to keep clear of several.
 */
export interface Box extends Point, Size {}

/** Beside the pointer or a grip, away from the middle of the wheel. */
export function beside(around: Box, out: Point, size: Size, view: Size): Point {
  const x = out.x < 0 ? around.x - GAP - size.width : around.x + around.width + GAP;
  const above = around.y - GAP - size.height;
  const below = around.y + around.height + GAP;
  const fitsAbove = above >= GAP;
  const fitsBelow = below + size.height <= view.height - GAP;
  const isAbove = out.y < 0 ? fitsAbove || !fitsBelow : fitsAbove && !fitsBelow;
  return { x: inside(x, size.width, view.width), y: isAbove ? above : below };
}

/** The way that the pointer goes to a grip, so that nothing comes between them. */
export function wayTo(from: Point, to: Point): readonly Box[] {
  // Each of them keeps the gap around it free, so there is no hole between two.
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / GAP);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const part = steps === 0 ? 0 : i / steps;
    const [x, y] = [from.x + part * (to.x - from.x), from.y + part * (to.y - from.y)];
    return { x, y, width: 0, height: 0 };
  });
}

/** The free place in the window that is nearest to the wanted one, or null without any. */
export function nearestFree(
  wanted: Point,
  size: Size,
  taken: readonly Box[],
  view: Size,
): Point | null {
  const most = { x: view.width - GAP - size.width, y: view.height - GAP - size.height };
  const along = (axis: "x" | "y", side: "width" | "height") => {
    const places = taken.flatMap((box) => [
      box[axis] + box[side] + GAP,
      box[axis] - GAP - size[side],
    ]);
    return [...new Set([wanted[axis], GAP, most[axis], ...places])].filter(
      (place) => place >= GAP && place <= most[axis],
    );
  };
  const ys = along("y", "height");
  const far = ({ x, y }: Point) => Math.hypot(x - wanted.x, y - wanted.y);
  let nearest: Point | null = null;
  for (const x of along("x", "width")) {
    for (const y of ys) {
      if (nearest && far({ x, y }) >= far(nearest)) continue;
      if (!taken.some((box) => isInTheWay(box, { x, y, ...size }))) nearest = { x, y };
    }
  }
  return nearest;
}

/**
 * Outside the wheel, each beside its scene. One that would cover another or something that is
 * taken goes to the nearest place above or below it, but not above the top.
 */
export function besideScenes(
  cards: readonly Card[],
  width: number,
  taken: readonly Box[] = [],
  top = -Infinity,
): Point[] {
  const wanted = cards.map((card, i) => {
    const x = card.at.x + GAP * card.out.x + (reach(card.out.x) * card.width) / 2 - card.width / 2;
    const y =
      card.at.y + GAP * card.out.y + (reach(card.out.y) * card.height) / 2 - card.height / 2;
    const within = inside(x, card.width, width);
    const isNarrow = within !== x && card.width > width / NARROW;
    return { i, x: within, y: isNarrow && card.below !== null ? card.below + GAP : y };
  });
  const places: Point[] = [];
  const done = [...taken];
  for (const { i, x, y: first } of wanted.toSorted((a, b) => a.y - b.y)) {
    const size = { width: cards[i].width, height: cards[i].height };
    const beside = done.filter((box) =>
      isInTheWay({ ...box, y: 0, height: 0 }, { ...size, x, y: 0 }),
    );
    const y = [
      first,
      ...beside.map((box) => box.y + box.height + GAP),
      ...beside.map((box) => box.y - GAP - size.height).filter((place) => place >= top),
    ]
      // The one below, where one above is as near.
      .toSorted((a, b) => Math.abs(a - first) - Math.abs(b - first))
      .find((place) => !beside.some((box) => isInTheWay(box, { ...size, x, y: place })));
    // Below the last one there is always room.
    places[i] = { x, y: y ?? first };
    done.push({ ...size, ...places[i] });
  }
  return places;
}

/** Whether two parts of the window are nearer to each other than the gap. */
function isInTheWay(one: Box, other: Box): boolean {
  // Sums of the same numbers differ a little.
  const gap = GAP - 0.001;
  return (
    one.x < other.x + other.width + gap &&
    other.x < one.x + one.width + gap &&
    one.y < other.y + other.height + gap &&
    other.y < one.y + one.height + gap
  );
}

/** On a diagonal a corner points to the scene, and at the top, bottom and sides an edge does. */
function reach(out: number): number {
  return Math.max(-1, Math.min(1, out * Math.SQRT2));
}

function inside(x: number, width: number, room: number): number {
  return Math.max(GAP, Math.min(x, room - GAP - width));
}
