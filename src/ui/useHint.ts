import { useEffect, useState } from "react";

const SHOWN_FOR = 3000;

/** A hint that goes by itself, and the way to show one. */
export function useHint(): readonly [string, (hint: string) => void] {
  const [hint, setHint] = useState({ words: "" });
  useEffect(() => {
    if (hint.words === "") return undefined;
    const timer = setTimeout(() => setHint({ words: "" }), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, [hint]);
  return [hint.words, (words) => setHint({ words })];
}
