import { useState } from "react";
import { keepList, readList } from "../../storage/device.ts";

const NAME = "folded-chapters";

/** The chapters that are folded in Detail, by their ids, which this device remembers. */
export function useFolded(): readonly [readonly string[], (id: string, isFolded: boolean) => void] {
  const [folded, setFolded] = useState(() => readList(NAME));
  return [
    folded,
    (id, isFolded) => {
      if (folded.includes(id) === isFolded) return;
      const next = isFolded ? [...folded, id] : folded.filter((other) => other !== id);
      keepList(NAME, next);
      setFolded(next);
    },
  ];
}
