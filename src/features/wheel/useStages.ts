import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { GuidePlace } from "../../model/guide.ts";
import { keysAreTaken } from "../../ui/keys.ts";

/** How long a hint stays after the pointer has left, so that it can go to it, in milliseconds. */
const LEAVE = 250;

/** The word whose hint shows. The keyboard is on it, or the pointer. */
export interface Hinted extends GuidePlace {
  readonly by: "keys" | "pointer";
}

/** Which word of the guide in the hub shows its hint. `onOpen` opens the advice about one. */
export function useStages(onOpen: (place: GuidePlace) => void) {
  const [hinted, setHinted] = useState<Hinted | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const stay = () => clearTimeout(timer.current);
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || keysAreTaken(event.target)) return;
    stay();
    setHinted(null);
    // Of the word with the focus, before the key closes what stands beside the page.
    if (hinted?.by === "keys") event.preventDefault();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onEscape(event);
    document.addEventListener("keydown", listen, true);
    return () => document.removeEventListener("keydown", listen, true);
  }, []);
  return {
    hinted,
    stay,
    hint: (next: Hinted) => {
      stay();
      setHinted(next);
    },
    /** Only what the pointer brought goes with it. */
    leave: () => {
      stay();
      timer.current = window.setTimeout(
        () => setHinted((now) => (now?.by === "pointer" ? null : now)),
        LEAVE,
      );
    },
    blur: () => setHinted((now) => (now?.by === "keys" ? null : now)),
    show: (place: GuidePlace) => {
      stay();
      setHinted(null);
      onOpen(place);
    },
  };
}

export type Stages = ReturnType<typeof useStages>;
