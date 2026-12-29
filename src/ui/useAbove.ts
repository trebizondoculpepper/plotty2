import { useLayoutEffect, useState } from "react";

/** How much of the page is above an element, in pixels, which changes as rows there wrap. */
export function useAbove(element: HTMLElement | null): number {
  const [above, setAbove] = useState(0);
  useLayoutEffect(() => {
    if (!element) return undefined;
    const measure = () =>
      setAbove(Math.round(element.getBoundingClientRect().top + window.scrollY));
    measure();
    // Whatever changes above it changes the height of the page.
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [element]);
  return above;
}
