/** The size of a card, and how far cards stand apart when they are in rows, in pixels. */
export const CARD = { width: 132, height: 84 } as const;
export const APART = { x: 146, y: 98 } as const;
/** How far a card lies from the one that it was made from, so that the line between them shows. */
const LINKED = { x: 250, y: 150 } as const;
const MARGIN = 14;

/** Where a card lies on the board, in whole pixels. */
export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Whether an idea has a place on the board. Without one it waits in a list until it gets one. */
export function isPlaced<Card extends Partial<Record<keyof Spot, number | null>>>(
  card: Card,
): card is Card & Spot {
  return typeof card.x === "number" && typeof card.y === "number";
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** The board, or a part of it. */
export type Board = Spot & Size;

interface Cell {
  readonly column: number;
  readonly row: number;
}

const keyOf = ({ column, row }: Cell) => `${column} ${row}`;

const spotOf = ({ column, row }: Cell): Spot => ({
  x: MARGIN + column * APART.x,
  y: MARGIN + row * APART.y,
});

/** The place on the grid that is nearest to a spot. */
function nearestCell({ x, y }: Spot): Cell {
  // Adding 0 turns -0 into 0.
  return {
    column: Math.round((x - MARGIN) / APART.x) + 0,
    row: Math.round((y - MARGIN) / APART.y) + 0,
  };
}

/** The spot where a card snaps to. */
export function snapped(spot: Spot): Spot {
  return spotOf(nearestCell(spot));
}

/** Where a card lies when all of them fill rows. */
export function inRows(index: number, columns: number): Spot {
  return spotOf({ column: index % columns, row: Math.floor(index / columns) });
}

/** Where a card belongs among others in rows, from where it is held. */
export function indexInRows(spot: Spot, columns: number, count: number): number {
  const { column, row } = nearestCell(spot);
  const index = Math.max(0, row) * columns + Math.min(columns - 1, Math.max(0, column));
  return Math.min(count - 1, index);
}

/** Puts every card at the nearest free place on the grid, from top to bottom and left to right. */
export function tidied<Card extends Spot>(cards: readonly Card[]): Card[] {
  const taken = new Set<string>();
  const places = new Map<Card, Spot>();
  for (const card of cards.toSorted((a, b) => a.y - b.y || a.x - b.x)) {
    const cell = nearestFree(card, taken);
    taken.add(keyOf(cell));
    places.set(card, spotOf(cell));
  }
  return cards.map((card) => ({ ...card, ...places.get(card) }));
}

/** A spot for a card that has none, in the first rows and clear of the others. */
export function freeSpot(cards: readonly Spot[]): Spot {
  for (let index = 0; ; index++) {
    const spot = inRows(index, 6);
    if (!cards.some((card) => overlap(card, spot))) return spot;
  }
}

/**
 * The nearest free spot to a card that leaves room for a line between the two. If there is one in
 * the part of the board that is seen, it is that one.
 */
export function spotBeside(card: Spot, cards: readonly Spot[], seen?: Board): Spot {
  const isFree = (spot: Spot) =>
    !cards.some(({ x, y }) => Math.abs(x - spot.x) < APART.x && Math.abs(y - spot.y) < APART.y);
  const isSeen = ({ x, y }: Spot) =>
    seen !== undefined &&
    x >= seen.x &&
    y >= seen.y &&
    x + CARD.width <= seen.x + seen.width &&
    y + CARD.height <= seen.y + seen.height;
  // With so many places, some are free unless the cards were piled up by the hundred.
  const steps = [0, 1, -1, 2, -2, 3, -3, 4, -4];
  const spots = steps
    .flatMap((down) => steps.map((across) => ({ across, down })))
    .filter(({ across, down }) => across !== 0 || down !== 0)
    .map(({ across, down }) => ({
      x: card.x + across * LINKED.x,
      y: card.y + down * LINKED.y,
      far: Math.hypot(across * LINKED.x, down * LINKED.y),
    }))
    .filter((spot) => spot.x >= 0 && spot.y >= 0 && isFree(spot))
    .toSorted((a, b) => Number(isSeen(b)) - Number(isSeen(a)) || a.far - b.far);
  const [{ x, y }] = [...spots, freeSpot(cards)];
  return { x, y };
}

/** The sides of a card on which another one can be put. */
export const SIDES = ["right", "left", "above", "below"] as const;
export type Side = (typeof SIDES)[number];

/** Where a card was, or beside that when another one lies there now. */
export function spotAgain(card: Spot, cards: readonly Spot[]): Spot {
  return cards.some((other) => overlap(other, card)) ? spotBeside(card, cards) : card;
}

/** The first place on one side of a card that is clear of the others. */
export function spotOnSide(card: Spot, side: Side, others: readonly Spot[]): Spot {
  const across = { right: 1, left: -1, above: 0, below: 0 }[side] * APART.x;
  const down = { right: 0, left: 0, above: -1, below: 1 }[side] * APART.y;
  for (let step = 1; ; step++) {
    const spot = { x: card.x + step * across, y: card.y + step * down };
    if (!others.some((other) => overlap(other, spot))) return spot;
  }
}

function overlap(one: Spot, other: Spot): boolean {
  return Math.abs(one.x - other.x) < CARD.width && Math.abs(one.y - other.y) < CARD.height;
}

/** The board without cards is as high as the part of the page that it has, and twice as wide. */
export function boardFor(cards: readonly Spot[], { width, height }: Size): Board {
  const left = Math.min(0, ...cards.map(({ x }) => x));
  const top = Math.min(0, ...cards.map(({ y }) => y));
  const right = Math.max(2 * width, ...cards.map(({ x }) => x + CARD.width));
  const bottom = Math.max(height, ...cards.map(({ y }) => y + CARD.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Moves cards together, as far as the board lets all of them. */
export function movedTogether<Card extends Spot>(
  cards: readonly Card[],
  by: Spot,
  board: Board,
): Card[] {
  const xs = cards.map(({ x }) => x);
  const ys = cards.map(({ y }) => y);
  const [right, bottom] = [
    board.x + board.width - CARD.width,
    board.y + board.height - CARD.height,
  ];
  const x = between(board.x - Math.min(...xs), by.x, right - Math.max(...xs));
  const y = between(board.y - Math.min(...ys), by.y, bottom - Math.max(...ys));
  return cards.map((card) => ({ ...card, x: card.x + x, y: card.y + y }));
}

/** The point to put in the middle of the view, so that it shows a place and nothing beside the board. */
export function middleFor(point: Spot, view: Size, board: Board): Spot {
  const along = (at: number, size: number, start: number, length: number) =>
    size >= length ? start + length / 2 : between(start + size / 2, at, start + length - size / 2);
  return {
    x: along(point.x, view.width, board.x, board.width),
    y: along(point.y, view.height, board.y, board.height),
  };
}

/** A spot anywhere in a part of the board, away from its edges. `random` gives from 0 up to 1. */
export function randomSpot(part: Board, random: () => number, edge = 0): Spot {
  const along = (start: number, length: number, size: number) =>
    Math.round(start + edge + random() * Math.max(0, length - size - 2 * edge));
  return {
    x: along(part.x, part.width, CARD.width),
    y: along(part.y, part.height, CARD.height),
  };
}

function between(least: number, value: number, most: number): number {
  return Math.max(least, Math.min(most, value));
}

function nearestFree(spot: Spot, taken: ReadonlySet<string>): Cell {
  // The board starts at the first row and column.
  const nearest = nearestCell(spot);
  const middle = { column: Math.max(0, nearest.column), row: Math.max(0, nearest.row) };
  let best: Cell | null = null;
  let least = Infinity;
  // Rings round the middle. One ring further than the first find, since corners are further away.
  for (let ring = 0; ; ring++) {
    for (let row = Math.max(0, middle.row - ring); row <= middle.row + ring; row++) {
      const edge = Math.abs(row - middle.row) === ring;
      const step = edge || ring === 0 ? 1 : 2 * ring;
      for (let column = middle.column - ring; column <= middle.column + ring; column += step) {
        const cell = { column, row };
        if (column < 0 || taken.has(keyOf(cell))) continue;
        const { x, y } = spotOf(cell);
        const distance = Math.hypot(x - spot.x, y - spot.y);
        if (distance >= least) continue;
        best = cell;
        least = distance;
      }
    }
    if (best && ring * APART.y > least) return best;
  }
}
