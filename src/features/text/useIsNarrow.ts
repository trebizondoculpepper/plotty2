import { useLayoutEffect, useState } from "react";

/** Too narrow for a margin beside the text that holds the title of a scene. */
const NARROW = 968;

/** Whether the text has no room for margins. Only this is kept, since every width would draw it again. */
export function useIsNarrow(element: HTMLElement | null): boolean {
  const [isNarrow, setIsNarrow] = useState(false);
  useLayoutEffect(() => {
    if (!element) return undefined;
    const measure = () => setIsNarrow(element.offsetWidth < NARROW);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return isNarrow;
}
