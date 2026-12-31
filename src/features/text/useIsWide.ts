import { useLayoutEffect, useState, type RefObject } from "react";

/** Whether a part of the page is at least so wide, in pixels. */
export function useIsWide(part: RefObject<HTMLElement | null>, from: number): boolean {
  const [isWide, setIsWide] = useState(false);
  useLayoutEffect(() => {
    const element = part.current;
    if (!element) return undefined;
    const measure = () => setIsWide(element.offsetWidth >= from);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [part, from]);
  return isWide;
}
