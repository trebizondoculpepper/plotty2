import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Story } from "../../model/story.ts";

interface Place {
  readonly scene: string;
  /** The paragraph within the scene, and its words, by which it is found again. */
  readonly at: number;
  readonly words: string;
  readonly isPrecis: boolean;
  readonly top: number;
  /** Where on the screen reading starts, below the top of the page. */
  readonly line: number;
}

/** About two lines, in pixels. */
const NEAR = 64;

/** Notes in the margin aren't what is read, nor is a précis that is hidden. */
const BLOCKS = ":is(p, li):not([data-margin-notes] *, [hidden] *)";

/**
 * Keeps the line that is being read where it is on the screen when the text before it changes.
 * The browser can't always, because a scene that changes can get new paragraphs. Gives a function for
 * right before a change, since the page hears a moment late that it was scrolled.
 */
export function useSamePlace(
  page: RefObject<HTMLElement | null>,
  story: Story,
  followed: string | null,
  /** What the author lets show, in words. */
  look: string,
  top: number,
): () => void {
  const place = useRef<Place | null>(null);
  /** How far the page is scrolled after this moved it, which isn't the reader going on. */
  const settled = useRef(-1);
  /** How wide the page was when its lines were last put back. */
  const width = useRef(0);

  const find = useCallback(() => {
    if (window.scrollY === settled.current) return;
    // When the lines get another length the browser scrolls too, and can be a line off. What was read
    // is put back below then. Further away the reader went on, right before the page changed.
    const before = place.current;
    if (before && page.current?.offsetWidth !== width.current) {
      const now = blockAt(page.current, before)?.getBoundingClientRect().top ?? Infinity;
      if (Math.abs(now - before.top) < NEAR) return;
    }
    settled.current = -1;
    place.current = placeIn(page.current, top);
  }, [page, top]);

  useEffect(() => {
    find();
    window.addEventListener("scroll", find, { passive: true });
    return () => window.removeEventListener("scroll", find);
  }, [find]);

  const goBack = useCallback(() => {
    const before = place.current;
    if (!before || window.scrollY === 0) return;
    const block = blockAt(page.current, before);
    const by = block ? block.getBoundingClientRect().top - before.top : 0;
    if (Math.abs(by) < 1) return;
    // Where the paragraphs stayed the same, the browser would move the page once more.
    const root = document.documentElement;
    root.style.setProperty("overflow-anchor", "none");
    // The page is only laid out after the first of these.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => root.style.removeProperty("overflow-anchor")),
    );
    window.scrollBy({ top: by, behavior: "instant" });
    settled.current = window.scrollY;
    // The browser rounds where it scrolls to. What was meant is kept, or it would add up.
    const now = placeIn(page.current, before.line);
    place.current = now && now.words === before.words ? { ...now, top: before.top } : now;
  }, [page]);

  useLayoutEffect(() => {
    // Where the author writes, the editor keeps the caret in sight.
    if (place.current && document.activeElement?.closest('[data-reads] [role="textbox"]')) {
      place.current = placeIn(page.current, place.current.line);
      return;
    }
    goBack();
  }, [page, story, followed, look, goBack]);

  // A dock that opens or closes makes the lines longer or shorter.
  useEffect(() => {
    const element = page.current;
    if (!element) return undefined;
    width.current = element.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth === width.current) return;
      width.current = element.offsetWidth;
      goBack();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [page, goBack]);

  return find;
}

function placeIn(page: HTMLElement | null, top: number): Place | null {
  const scenes = page?.querySelectorAll<HTMLElement>("[data-reads]") ?? [];
  for (const scene of scenes) {
    if (scene.getBoundingClientRect().bottom <= top) continue;
    const blocks = [...scene.querySelectorAll<HTMLElement>(BLOCKS)];
    const at = blocks.findIndex((block) => block.getBoundingClientRect().bottom > top);
    if (at < 0) continue;
    return {
      scene: scene.dataset.reads ?? "",
      at,
      words: blocks[at].textContent,
      isPrecis: blocks[at].closest("[data-precis]") !== null,
      top: blocks[at].getBoundingClientRect().top,
      line: top,
    };
  }
  return null;
}

/** The paragraph with the same words that is nearest to where it was, or else the one there now. */
function blockAt(
  page: HTMLElement | null,
  { scene, at, words, isPrecis }: Place,
): HTMLElement | undefined {
  const inScene = `[data-reads="${CSS.escape(scene)}"] ${BLOCKS}`;
  const blocks = [...(page?.querySelectorAll<HTMLElement>(inScene) ?? [])];
  const same = blocks
    .map((block, i) => ({ block, far: Math.abs(i - at) }))
    .filter(({ block }) => block.textContent === words)
    .sort((a, b) => a.far - b.far);
  if (same.length > 0) return same[0].block;
  // The text stands where a précis was that doesn't show any more.
  return blocks[isPrecis ? 0 : Math.min(at, blocks.length - 1)];
}
