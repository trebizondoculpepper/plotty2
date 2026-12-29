import type { Story } from "./story.ts";

export const CIRCLES = ["inner", "middle", "outer"] as const;
export type Circle = (typeof CIRCLES)[number];

/** The words in the middle of the wheel. */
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

/** The words of the Story Circle, with which every story begins. */
export const FIRST_HUB: HubWords = {
  inner: ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"],
  middle: ["Familiar", "Unfamiliar", "Death", "Life"],
  outer: ["Order", "Ignorance", "Chaos", "Enlightenment"],
  hidden: [],
};

/** Changes the words, and which circles show. Without a difference the story stays the same one. */
export function editHub(story: Story, hub: HubWords): Story {
  const clean = cleanHub(hub);
  return sameHub(clean, story.hub) ? story : { ...story, hub: clean };
}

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
