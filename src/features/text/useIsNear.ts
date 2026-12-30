import { useEffect, useState, type RefObject } from "react";

/** Whether a part of the page is in the window, or less than another window away from it. */
export function useIsNear(part: RefObject<HTMLElement | null>): boolean {
  const [isNear, setIsNear] = useState(false);
  useEffect(() => {
    if (!part.current) return undefined;
    const observer = new IntersectionObserver(
      (entries) => setIsNear(entries.at(-1)?.isIntersecting ?? false),
      { rootMargin: "100% 0px" },
    );
    observer.observe(part.current);
    return () => observer.disconnect();
  }, [part]);
  return isNear;
}
