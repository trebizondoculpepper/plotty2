export const CIRCLES = ["inner", "middle", "outer"] as const;
export type Circle = (typeof CIRCLES)[number];

/** Words for the middle of the wheel. An older version let the author change them. */
export interface HubWords {
  /** Eight stages, clockwise from the top. */
  readonly inner: readonly string[];
  /** Four, clockwise from the top right. They also name the quarters. */
  readonly middle: readonly string[];
  /** Four, clockwise from the top. */
  readonly outer: readonly string[];
  /** In the order of `CIRCLES`, without repeats. */
  readonly hidden: readonly Circle[];
}

/** The words that every story has. The wheel shows the contrasts, and these name the quarters. */
export const FIRST_HUB: HubWords = {
  inner: ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"],
  middle: ["Familiar", "Unfamiliar", "Death", "Life"],
  outer: ["Order", "Ignorance", "Chaos", "Enlightenment"],
  hidden: [],
};

/** Each word on one line, and none empty. */
export function cleanHub({ inner, middle, outer, hidden }: HubWords): HubWords {
  const clean = (words: readonly string[]) =>
    words.map((word) => word.trim().replace(/\s+/g, " ") || "Untitled");
  return {
    inner: clean(inner),
    middle: clean(middle),
    outer: clean(outer),
    hidden: CIRCLES.filter((circle) => hidden.includes(circle)),
  };
}

export function sameHub(a: HubWords, b: HubWords): boolean {
  return (
    JSON.stringify(CIRCLES.map((circle) => a[circle])) ===
      JSON.stringify(CIRCLES.map((circle) => b[circle])) && a.hidden.join() === b.hidden.join()
  );
}
