import { useMemo, useSyncExternalStore } from "react";
import { onSkinChange } from "../theme/skins.ts";
import { measureIn, type Measure } from "./measure.ts";

const fontOfPage = () => getComputedStyle(document.body).fontFamily;

/** Measures words in the font of the page, which another skin can change. */
export function useMeasure(): Measure {
  const font = useSyncExternalStore(onSkinChange, fontOfPage);
  return useMemo(() => measureIn(font), [font]);
}
