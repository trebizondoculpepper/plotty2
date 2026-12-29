import { useState } from "react";
import { keepSize, readSize } from "../../storage/device.ts";

export const WIDTHS = { min: 180, max: 800 } as const;
/** One press of an arrow key on the edge, in pixels. */
export const STEP = 20;
const START = 300;
const NAME = "contents-width";

/** How wide the contents are, which this device remembers. */
export function useContentsWidth(): readonly [number, (wanted: number) => void] {
  const [width, setWidth] = useState(() => inside(readSize(NAME, START)));
  return [
    width,
    (wanted) => {
      keepSize(NAME, inside(wanted));
      setWidth(inside(wanted));
    },
  ];
}

function inside(width: number): number {
  return Math.round(Math.min(WIDTHS.max, Math.max(WIDTHS.min, width)));
}
