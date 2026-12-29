import { useLayoutEffect, useState } from "react";

/** The height of the top of the page, which stays in sight over a view that scrolls. */
export function useTopHeight(): number {
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const header = document.querySelector("header");
    if (!header) return undefined;
    const measure = () => setTop(header.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return top;
}
