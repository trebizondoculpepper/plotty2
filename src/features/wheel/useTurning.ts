import { useEffect, useEffectEvent, type RefObject } from "react";

/** For each pixel that two fingers or a scroll wheel go sideways. */
const DEGREES = 0.25;
/** Some mice count in lines. */
const LINE = 16;
/** Fingers that pinch turn a little too. Only a twist beyond this many degrees is meant. */
const MEANT = 10;

/**
 * Turns the wheel with a sideways swipe or scroll wheel, and with a twist where the browser reports
 * one, which is Safari. The page still scrolls up and down, and a pinch zooms it.
 */
export function useTurning(drawing: RefObject<SVGSVGElement | null>, onTurn: (by: number) => void) {
  const turnBy = useEffectEvent(onTurn);
  useEffect(() => {
    const element = drawing.current;
    if (!element) return undefined;
    let twisted: number | null = null;
    const listening = new AbortController();
    const { signal } = listening;
    const swipe = (event: WheelEvent) => {
      const { deltaX, deltaY, deltaMode, ctrlKey } = event;
      // With Ctrl it is a pinch.
      if (ctrlKey || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      // The browser would go back a page.
      event.preventDefault();
      // The top of the wheel goes where the fingers go.
      turnBy(-deltaX * DEGREES * (deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE : 1));
    };
    const twist = (event: Event) => {
      if (!("rotation" in event) || typeof event.rotation !== "number") return;
      const { rotation } = event;
      if (twisted === null && Math.abs(rotation) < MEANT) return;
      turnBy(rotation - (twisted ?? Math.sign(rotation) * MEANT));
      twisted = rotation;
    };
    const begin = () => {
      twisted = null;
    };
    element.addEventListener("wheel", swipe, { passive: false, signal });
    element.addEventListener("gesturestart", begin, { signal });
    element.addEventListener("gesturechange", twist, { signal });
    return () => listening.abort();
  }, [drawing]);
}
