import { useLayoutEffect, useRef } from "react";

/**
 * Lets a page that is about to get shorter keep where it is scrolled to, also at its very end. The
 * room goes when another view opens.
 */
export function keepRoom(): void {
  document.body.style.minHeight = `${window.scrollY + window.innerHeight}px`;
}

/**
 * Keeps the page where it is while a change makes the bar at the top higher or lower. Otherwise the
 * second click of a double click would meet something else than the first. The room that a short page
 * gets for that goes when another view opens.
 */
export function useStillPage(change: unknown, view: string | undefined): void {
  const height = useRef<number | null>(null);
  useLayoutEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const before = height.current ?? header.offsetHeight;
    height.current = header.offsetHeight;
    const goal = window.scrollY + height.current - before;
    document.body.style.minHeight = "";
    // A short page couldn't scroll that far.
    const end = window.innerHeight + goal;
    if (before < height.current && document.documentElement.scrollHeight < end) {
      document.body.style.minHeight = `${end}px`;
    }
    if (before !== height.current) window.scrollTo({ top: goal, behavior: "instant" });
    // Also when the window or the words in the bar change its height.
    const observer = new ResizeObserver(() => {
      height.current = header.offsetHeight;
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [change]);
  useLayoutEffect(() => {
    document.body.style.minHeight = "";
  }, [view]);
}
