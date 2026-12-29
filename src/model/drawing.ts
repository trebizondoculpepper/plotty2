/*
 * A sketch on an idea. The story keeps it as text: strokes with "/" between them, in the order in
 * which they were drawn. The specification of Ideas describes that text.
 */

export type Tool = "pen" | "marker" | "eraser";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Stroke {
  readonly tool: Tool;
  /** The number of its colour, from 0 to 3. The skin says what that looks like. */
  readonly ink: number;
  /** In units of the sheet, with one decimal. */
  readonly width: number;
  /** Whole units, and at least one point. */
  readonly points: readonly Point[];
}

/** The size of the paper, in units that scale to the place it has. */
export const SHEET = { width: 620, height: 520 } as const;
/** The most characters that a drawing can have, which are bytes too. */
export const FULL = 102_400;
export const INKS = [0, 1, 2, 3] as const;
const WIDTHS: Readonly<Record<Tool, number>> = { pen: 3, marker: 14, eraser: 22 };

const SIGNS: Readonly<Record<string, Tool>> = { p: "pen", m: "marker", e: "eraser" };
const SIGN_OF: Readonly<Record<Tool, string>> = { pen: "p", marker: "m", eraser: "e" };
/** Points that are closer than this, across and down together, are one. */
const APART = 3;
/** Anything beyond this isn't a place on the paper, or near it. */
const LARGEST = 1_000_000;

/** The strokes of a drawing. What makes no sense is skipped. */
export function readDrawing(text: string): readonly Stroke[] {
  return text.split("/").flatMap((part) => readStroke(part) ?? []);
}

export function writeDrawing(strokes: readonly Stroke[]): string {
  return strokes.map(writeStroke).join("/");
}

export function writeStroke({ tool, ink, width, points }: Stroke): string {
  let last: Point = { x: 0, y: 0 };
  const steps = points.flatMap((point) => {
    const step = [point.x - last.x, point.y - last.y];
    last = point;
    return step;
  });
  const numbers = steps.map((step) => step.toString(36)).join(".");
  return `${SIGN_OF[tool]}${ink}:${Math.round(width * 10).toString(36)}:${numbers}`;
}

function readStroke(text: string): Stroke | null {
  const [kind, width, points] = text.split(":");
  const tool = SIGNS[kind.charAt(0)];
  if (tool === undefined || points === undefined) return null;
  const steps: number[] = [];
  for (const each of points.split(".")) {
    const step = readNumber(each);
    if (step === null) return null;
    steps.push(step);
  }
  if (steps.length < 2) return null;
  const found: Point[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i + 1 < steps.length; i += 2) {
    x += steps[i];
    y += steps[i + 1];
    found.push({ x, y });
  }
  const tenths = readNumber(width) ?? 0;
  const ink = INKS.find((each) => String(each) === kind.slice(1)) ?? 0;
  return { tool, ink, width: tenths > 0 ? tenths / 10 : WIDTHS.pen, points: found };
}

function readNumber(text: string): number | null {
  if (!/^-?[0-9a-z]+$/.test(text)) return null;
  const number = Number.parseInt(text, 36);
  // Adding 0 turns -0 into 0.
  return Math.abs(number) <= LARGEST ? number + 0 : null;
}

/** The points of a stroke with one more, on the paper, or the same when that is too near. */
export function withPoint(points: readonly Point[], { x, y }: Point): readonly Point[] {
  const on = (size: number, at: number) => Math.round(Math.min(size, Math.max(0, at)));
  const point = { x: on(SHEET.width, x), y: on(SHEET.height, y) };
  const last = points.at(-1);
  const isNear = last && Math.abs(point.x - last.x) + Math.abs(point.y - last.y) < APART;
  return isNear ? points : [...points, point];
}

/** How wide a stroke is, with the pressure from 0 to 1 of each of its points if there was any. */
export function widthOf(tool: Tool, pressures: readonly number[]): number {
  if (pressures.length === 0) return WIDTHS[tool];
  const mean = pressures.reduce((sum, each) => sum + each, 0) / pressures.length;
  return Math.round(WIDTHS[tool] * (0.6 + mean) * 10) / 10;
}

/** Drawings on top of each other, or only the first when they are too large together. */
export function stacked(drawings: readonly string[]): string {
  const all = drawings.filter((drawing) => drawing !== "");
  const whole = all.join("/");
  return whole.length <= FULL ? whole : all[0];
}

/** A drawing without its last stroke. */
export function withoutLast(drawing: string): string {
  return drawing.slice(0, Math.max(0, drawing.lastIndexOf("/")));
}
