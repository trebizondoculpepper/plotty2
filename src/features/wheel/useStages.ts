import { useEffect, useEffectEvent, useRef, useState } from "react";
import { keysAreTaken } from "../../ui/keys.ts";

/** How long a hint stays after the pointer has left, so that it can go to it, in milliseconds. */
const LEAVE = 250;

/** A word of the guide in the hub: which of its stages, or of its broader concepts, from 0. */
export interface Place {
  readonly layer: "stages" | "concepts";
  readonly at: number;
}

/** The word whose hint shows. The keyboard is on it, or the pointer. */
export interface Hinted extends Place {
  readonly by: "keys" | "pointer";
}

/** Which word of the guide in the hub shows its hint, and which one its note. */
export function useStages() {
  const [hinted, setHinted] = useState<Hinted | null>(null);
  const [open, setOpen] = useState<Place | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const stay = () => clearTimeout(timer.current);
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || keysAreTaken(event.target)) return;
    stay();
    setHinted(null);
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onEscape(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
  return {
    hinted,
    open,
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
    show: (place: Place) => {
      stay();
      setHinted(null);
      setOpen(place);
    },
    close: () => setOpen(null),
  };
}

export type Stages = ReturnType<typeof useStages>;
