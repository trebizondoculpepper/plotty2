import { patternOf } from "../model/words.ts";

/** Where something that was looked for is on the page. */
export interface FoundPlace {
  /** What holds it, such as a window. */
  readonly within: string;
  /** How the name of its field begins. Without one, what holds it is the place itself. */
  readonly field?: string;
  /** The place is plain text that has the words. */
  readonly isText?: boolean;
}

/** How many frames something gets to appear. */
const PATIENCE = 90;

/**
 * Gives the focus to a place that is about to be on the page. The first of the words in it is
 * selected, so that the author sees where it is. An author who goes on with something else before
 * that keeps the focus there.
 */
export function showFound({ within, field, isText = false }: FoundPlace, words: string): void {
  let frames = 0;
  const goneOn = new AbortController();
  for (const sign of ["pointerdown", "keydown", "input"]) {
    const options = { capture: true, signal: goneOn.signal };
    document.addEventListener(sign, () => goneOn.abort(), options);
  }
  const look = () => {
    if (goneOn.signal.aborted) return;
    frames += 1;
    const all = [...document.querySelectorAll<HTMLElement>(within)];
    // Several Inspectors can be about the same thing. The one that was meant has the focus.
    const hasFocus = (each: HTMLElement) =>
      each.closest("[data-window]")?.contains(document.activeElement) === true;
    const holder = all.find(hasFocus) ?? all.at(0) ?? null;
    const place = holder && field !== undefined ? fieldIn(holder, field) : holder;
    if (!place && frames < PATIENCE) {
      requestAnimationFrame(look);
      return;
    }
    goneOn.abort();
    if (place) select(place, words, isText);
  };
  // What opens takes the focus itself first.
  requestAnimationFrame(() => requestAnimationFrame(look));
}

function fieldIn(holder: HTMLElement, name: string): HTMLElement | null {
  const fields = holder.querySelectorAll<HTMLElement>('input, textarea, [role="textbox"]');
  return [...fields].find((each) => nameOf(each).startsWith(name)) ?? null;
}

function nameOf(field: HTMLElement): string {
  const label = field.getAttribute("aria-label");
  if (label !== null) return label;
  const hasLabels = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;
  return (hasLabels && field.labels?.[0]?.textContent.trim()) || "";
}

function select(place: HTMLElement, words: string, isText: boolean): void {
  place.focus();
  place.scrollIntoView({ block: "nearest" });
  const pattern = patternOf(words);
  // A checkbox has no words of its own.
  if (!pattern || (place instanceof HTMLInputElement && place.type === "checkbox")) return;
  if (place instanceof HTMLInputElement || place instanceof HTMLTextAreaElement) {
    const match = pattern.exec(place.value);
    if (match) place.setSelectionRange(match.index, match.index + match[0].length);
    return;
  }
  if (place.isContentEditable) selectText(place.querySelectorAll("p, li"), pattern);
  else if (isText) selectText([place], pattern);
}

/** The words can begin in one piece of formatted text and end in the next. */
function selectText(lines: Iterable<Element>, pattern: RegExp): void {
  for (const line of lines) {
    const match = pattern.exec(line.textContent);
    if (!match) continue;
    const start = pointAt(line, match.index);
    const end = pointAt(line, match.index + match[0].length);
    if (!start || !end) return;
    document.getSelection()?.setBaseAndExtent(...start, ...end);
    line.scrollIntoView({ block: "center" });
    return;
  }
}

function pointAt(line: Element, offset: number): [Node, number] | null {
  const pieces = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  let left = offset;
  while (pieces.nextNode()) {
    const { currentNode } = pieces;
    const { length } = currentNode.textContent ?? "";
    if (left <= length) return [currentNode, left];
    left -= length;
  }
  return null;
}
