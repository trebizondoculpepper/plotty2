import { useEffect } from "react";
import { lettersOf, type Match } from "../../model/replaceWords.ts";

/** The style for it is in Text.module.css. */
const NAME = "found-words";

/** How many frames an editor gets to appear. */
const PATIENCE = 90;

const PARTS = { text: "draft", precis: "precis" } as const;

/** The text of a scene on the page that a match is in, if it shows. */
function boxOf({ place }: Match): HTMLElement | null {
  if (place.field === "notes") return null;
  return document.querySelector(
    `[data-reads="${CSS.escape(place.id)}"] [data-${PARTS[place.field]}]:not([hidden]) [role=textbox]`,
  );
}

/** Where the words of a match are in its text. An editor puts more into it, such as the numbers of notes. */
function rangeOf(box: HTMLElement, { text, from, to }: Match): Range | null {
  // The page has no letters for the end of a line.
  const breaks = (end: number) => lettersOf(text).plain.slice(0, end).split("\n").length - 1;
  const [start, end] = [from - breaks(from), to - breaks(from)];
  const nodes = document.createTreeWalker(box, NodeFilter.SHOW_ALL, (node) => {
    if (node instanceof Text) return NodeFilter.FILTER_ACCEPT;
    const isExtra = node instanceof Element && node.matches(".ProseMirror-widget, [aria-hidden]");
    return isExtra ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
  });
  const range = document.createRange();
  let at = 0;
  let hasStart = false;
  while (nodes.nextNode()) {
    const { currentNode } = nodes;
    const { length } = currentNode.textContent ?? "";
    if (!hasStart && start < at + length) {
      range.setStart(currentNode, start - at);
      hasStart = true;
    }
    if (hasStart && end <= at + length) {
      range.setEnd(currentNode, end - at);
      return range;
    }
    at += length;
  }
  return null;
}

/** Scrolls the page to the words, unless they can be seen already. */
export function scrollToWords(match: Match, covered: number): void {
  const box = boxOf(match);
  const range = box && rangeOf(box, match);
  if (!range) return;
  const { top, bottom } = range.getBoundingClientRect();
  if (top >= covered && bottom <= window.innerHeight - 24) return;
  const middle = (covered + window.innerHeight) / 2;
  window.scrollBy({ top: top - middle, behavior: "instant" });
}

/** Takes the focus to the words and selects them, as soon as their text has its editor. */
export function selectWords(match: Match): void {
  let frames = 0;
  boxOf(match)?.focus({ preventScroll: true });
  const look = () => {
    frames += 1;
    const box = boxOf(match);
    if (!box?.isContentEditable) {
      if (frames < PATIENCE) requestAnimationFrame(look);
      return;
    }
    box.focus({ preventScroll: true });
    const range = rangeOf(box, match);
    if (!range) return;
    const { startContainer, startOffset, endContainer, endOffset } = range;
    document.getSelection()?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
  };
  requestAnimationFrame(look);
}

/** Marks the words of a match in the text, without changing that. An older browser marks nothing. */
export function useMarkedWords(match: Match | null): void {
  useEffect(() => {
    if (!match || !("highlights" in CSS)) return undefined;
    const draw = () => {
      const box = boxOf(match);
      const range = box && rangeOf(box, match);
      if (range) CSS.highlights.set(NAME, new Highlight(range));
      else CSS.highlights.delete(NAME);
    };
    draw();
    // An editor comes as the text gets near, and its words are others then.
    const scene = document.querySelector(`[data-reads="${CSS.escape(match.place.id)}"]`);
    const observer = new MutationObserver(draw);
    if (scene) observer.observe(scene, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      CSS.highlights.delete(NAME);
    };
  }, [match]);
}
