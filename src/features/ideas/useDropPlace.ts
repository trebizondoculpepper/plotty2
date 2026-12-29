import { useEffect, useRef, useState } from "react";
import type { Spot } from "../../model/ideaBoard.ts";
import { placeUnder, type DropPlace } from "./dropPlaces.ts";

/** This near to the edge of the list, in pixels, a held card scrolls it. */
const EDGE = 32;
/** How far it scrolls each time, and how often. */
const SCROLL = 6;
const EVERY = 16;

/** Follows a card that is held over the places that take ideas. */
export function useDropPlace() {
  const [over, setOver] = useState<DropPlace | null>(null);
  /** Up or down, while the list scrolls. */
  const [scrolls, setScrolls] = useState(0);
  /** Where a card is held, if one is. */
  const point = useRef<Spot | null>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrolls === 0) return undefined;
    const timer = setInterval(() => {
      list.current?.scrollBy(0, scrolls * SCROLL);
    }, EVERY);
    return () => clearInterval(timer);
  }, [scrolls]);

  function hold(at: Spot) {
    point.current = at;
    setOver(placeUnder(at.x, at.y));
    const box = list.current?.getBoundingClientRect();
    const isInside =
      box && at.x > box.left && at.x < box.right && at.y > box.top && at.y < box.bottom;
    if (!isInside) setScrolls(0);
    else setScrolls(at.y < box.top + EDGE ? -1 : at.y > box.bottom - EDGE ? 1 : 0);
  }

  /** Another place can come under the card when the list scrolls. */
  function look() {
    if (point.current) setOver(placeUnder(point.current.x, point.current.y));
  }

  function release() {
    point.current = null;
    setOver(null);
    setScrolls(0);
  }

  return { over, list, hold, look, release };
}
