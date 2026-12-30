import { useState } from "react";

/** A window that is narrower, in pixels, has no room for more beside a menu. */
const BESIDE = 560;

/** Whether what a menu opens stands below its item. A resize closes the menu, so it can't get out of date. */
export function useIsNarrow(): boolean {
  const [isNarrow] = useState(() => window.innerWidth < BESIDE);
  return isNarrow;
}
