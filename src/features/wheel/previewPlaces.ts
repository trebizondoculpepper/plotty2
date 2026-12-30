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

/** Beside the pointer, away from the middle of the wheel, and never under the pointer. */
export function besidePointer(at: Point, out: Point, size: Size, view: Size): Point {
  const x = out.x < 0 ? at.x - GAP - size.width : at.x + GAP;
  const [above, below] = [at.y - GAP - size.height, at.y + GAP];
  const fitsAbove = above >= GAP;
  const fitsBelow = below + size.height <= view.height - GAP;
  const isAbove = out.y < 0 ? fitsAbove || !fitsBelow : fitsAbove && !fitsBelow;
  return { x: inside(x, size.width, view.width), y: isAbove ? above : below };
}

/** Outside the wheel, each beside its scene. One that would cover another goes below it. */
export function besideScenes(cards: readonly Card[], width: number): Point[] {
  const wanted = cards.map((card, i) => {
    const x = card.at.x + GAP * card.out.x + (reach(card.out.x) * card.width) / 2 - card.width / 2;
    const y =
      card.at.y + GAP * card.out.y + (reach(card.out.y) * card.height) / 2 - card.height / 2;
    const within = inside(x, card.width, width);
    const isNarrow = within !== x && card.width > width / NARROW;
    return { i, x: within, y: isNarrow && card.below !== null ? card.below + GAP : y };
  });
  const places: Point[] = [];
  const done: { x: number; y: number; card: Card }[] = [];
  for (const { i, x, y: first } of wanted.toSorted((a, b) => a.y - b.y)) {
    const card = cards[i];
    let y = first;
    for (;;) {
      const inTheWay = done.find(
        (other) =>
          x < other.x + other.card.width + GAP &&
          other.x < x + card.width + GAP &&
          y < other.y + other.card.height + GAP &&
          other.y < y + card.height + GAP,
      );
      if (!inTheWay) break;
      y = inTheWay.y + inTheWay.card.height + GAP;
    }
    done.push({ x, y, card });
    places[i] = { x, y };
  }
  return places;
}

/** On a diagonal a corner points to the scene, and at the top, bottom and sides an edge does. */
function reach(out: number): number {
  return Math.max(-1, Math.min(1, out * Math.SQRT2));
}

function inside(x: number, width: number, room: number): number {
  return Math.max(GAP, Math.min(x, room - GAP - width));
}
