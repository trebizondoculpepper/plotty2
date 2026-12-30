import { useLayoutEffect, useRef } from "react";

/**
 * Keeps the page where it is while a change makes the bar at the top higher or lower. Otherwise the
 * second click of a double click would meet something else than the first.
 */
export function useStillPage(change: unknown): void {
  const height = useRef<number | null>(null);
  useLayoutEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const before = height.current ?? header.offsetHeight;
    height.current = header.offsetHeight;
    const goal = window.scrollY + height.current - before;
    // A short page couldn't scroll that far.
    const room = goal > window.scrollY ? `${window.innerHeight + goal}px` : "";
    document.body.style.minHeight = room;
    if (before !== height.current) window.scrollTo({ top: goal, behavior: "instant" });
    // Also when the window or the words in the bar change its height.
    const observer = new ResizeObserver(() => {
      height.current = header.offsetHeight;
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [change]);
}
