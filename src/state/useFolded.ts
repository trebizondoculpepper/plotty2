import { useState } from "react";
import { keepList, readList } from "../storage/device.ts";

/** The chapters that are folded in one place, by their ids, which this device remembers. */
export function useFolded(
  name: string,
): readonly [readonly string[], (ids: readonly string[], isFolded: boolean) => void] {
  const [folded, setFolded] = useState(() => readList(name));
  return [
    folded,
    (ids, isFolded) => {
      const others = folded.filter((id) => !ids.includes(id));
      const next = isFolded ? [...others, ...ids] : others;
      keepList(name, next);
      setFolded(next);
    },
  ];
}
