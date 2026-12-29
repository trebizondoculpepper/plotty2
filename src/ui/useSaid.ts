import { createContext, useCallback, useContext, useState } from "react";

/** How often the author has undone or redone something. */
export const TurnsContext = createContext(0);

/** What a screen reader is told next, such as where a scene is now. Undo makes it untrue, so that ends it. */
export function useSaid(turns = 0) {
  const now = useContext(TurnsContext) + turns;
  const [kept, setKept] = useState({ words: "", at: now });
  const say = useCallback(
    (words: string) =>
      // The same words again are only read when the text differs, if only by a space.
      setKept((last) => ({ words: words === last.words ? `${words}\u00A0` : words, at: now })),
    [now],
  );
  return [kept.at === now ? kept.words : "", say] as const;
}
