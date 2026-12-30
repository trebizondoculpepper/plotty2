import { useEffect, useState, type RefObject } from "react";

/** How many units of the drawing a button needs for each pixel, so that it is never too small. */
export function useUnit(drawing: RefObject<SVGSVGElement | null>, size: number): number {
  const [unit, setUnit] = useState(1);
  useEffect(() => {
    if (!drawing.current) return undefined;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.width > 0) setUnit(Math.max(1, size / contentRect.width));
    });
    observer.observe(drawing.current);
    return () => observer.disconnect();
  }, [drawing, size]);
  return unit;
}
