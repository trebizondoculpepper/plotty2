import { useState, useSyncExternalStore } from "react";
import { keepPlace, readPlace, type Place } from "../storage/device.ts";
import { inside, reopened, sized, withinReach, type WindowLimits } from "./windowPlace.ts";

function onResize(changed: () => void) {
  window.addEventListener("resize", changed);
  return () => window.removeEventListener("resize", changed);
}

/**
 * Where a window stands, which this device remembers under a name. The place that the author
 * chose is kept as it is, so a screen that was small for a while doesn't change it.
 */
export function useWindowPlace(name: string, start: Place, limits: WindowLimits) {
  const [chosen, setChosen] = useState(() => readPlace(name));
  const screen = {
    width: useSyncExternalStore(onResize, () => window.innerWidth),
    height: useSyncExternalStore(onResize, () => window.innerHeight),
  };
  const shown = chosen
    ? reopened(sized(chosen, limits, screen), screen)
    : inside(sized(start, limits, screen), screen);

  function put(place: Place) {
    setChosen(place);
    keepPlace(name, place);
  }
  return {
    place: shown,
    move: (x: number, y: number) => {
      const { width, height } = chosen ?? start;
      const { x: nearX, y: nearY } = withinReach({ ...shown, x, y }, screen);
      put({ x: nearX, y: nearY, width, height });
    },
    resize: (width: number, height: number) => {
      put(sized({ ...shown, width, height }, limits, screen));
    },
  };
}
