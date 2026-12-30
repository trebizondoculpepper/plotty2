import type { Guide, Perimeter } from "../../guides/guide.ts";
import type { Arc } from "./geometry.ts";
import type { Place } from "./useStages.ts";

/** The words of one layer of a guide. Either layer can be missing. */
export function wordsOf(guide: Guide, layer: Place["layer"]) {
  return layer === "stages" ? guide.stages : (guide.perimeter?.concepts ?? []);
}

/** Of eight contrasts, those on the two lines have longer parts than those between them. */
const CROSS = { onLine: 3, between: 2 };

/** Where the parts of the concepts are on the circle, clockwise from the top. */
export function perimeterArcs({ concepts, isCross }: Perimeter): readonly Arc[] {
  const shares = concepts.map(({ over = 1 }, i) => {
    if (!isCross) return over;
    return isOnLine(i) ? CROSS.onLine : CROSS.between;
  });
  const total = shares.reduce((sum, share) => sum + share, 0);
  const widths = shares.map((share) => (share / total) * 360);
  const first = isCross ? -widths[0] / 2 : 0;
  return widths.map((width, i) => ({
    start: first + widths.slice(0, i).reduce((sum, one) => sum + one, 0),
    width,
  }));
}

export function isOnLine(concept: number): boolean {
  return concept % 2 === 0;
}

/** What the guide calls the quarter of the wheel at this angle, if it has a word for it. */
export function quarterName(guide: Guide | null, angle: number): string | null {
  if (!guide?.perimeter?.isCross) return null;
  return guide.perimeter.concepts[2 * Math.floor(angle / 90) + 1]?.name ?? null;
}
