import { useLayoutEffect, useState } from "react";

/**
 * How much of the window the top of the page takes, over a view that scrolls. In a low window that is
 * nothing, since it scrolls away there. Null until it is measured.
 */
export function useTopHeight(): number | null {
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const measure = () =>
      setTop(getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    // A lower window can leave its size as it is.
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return top;
}

/**
 * Whether the page has to stay where it is as a view opens: the keys are in the top of the page, and
 * going to a scene would take that out of sight.
 */
export const isLeftBehind = (top: number): boolean =>
  top === 0 && document.querySelector("header :focus-visible") !== null;
