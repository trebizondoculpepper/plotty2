import { useEffect, useRef, useState } from "react";
import type { Turns } from "../../storage/screens.ts";
import { onCircle } from "./geometry.ts";

const DURATION = 350;

/** Smooth acceleration and braking on each leg, with a single small overshoot. */
export function returning(angle: number, progress: number): number {
  if (progress >= 1 || angle === 0) return 0;
  const distance = angle >= 180 ? 360 - angle : -angle;
  const extra = Math.sign(distance) * Math.min(3, Math.abs(distance) * 0.04);
  const peak = 0.78;
  const t = progress < peak ? progress / peak : (progress - peak) / (1 - peak);
  // The same curve as `--settle`, which what moves without a rebound uses.
  const ease = t * t * (3 - 2 * t);
  return onCircle(progress < peak ? angle + (distance + extra) * ease : extra * (1 - ease));
}

/** Store only the destination. The in-between angles belong to this drawing alone. */
export function useReset(owner: object) {
  const [frame, setFrame] = useState<{ owner: object; turns: Turns } | null>(null);
  const request = useRef<number | null>(null);
  function stop() {
    if (request.current !== null) cancelAnimationFrame(request.current);
    request.current = null;
  }
  useEffect(() => cancel, [owner]);
  function cancel() {
    stop();
    setFrame(null);
  }
  /** What is unplaced keeps its angle while it is hidden. */
  function start(from: Turns, hasUnplaced: boolean) {
    stop();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setFrame(null);
      return;
    }
    setFrame({ owner, turns: from });
    const began = performance.now();
    function draw(time: number) {
      const progress = Math.max(0, time - began) / DURATION;
      if (progress >= 1) {
        request.current = null;
        setFrame(null);
        return;
      }
      setFrame({
        owner,
        turns: {
          story: returning(from.story, progress),
          unplaced: hasUnplaced ? returning(from.unplaced, progress) : from.unplaced,
        },
      });
      request.current = requestAnimationFrame(draw);
    }
    request.current = requestAnimationFrame(draw);
  }
  return { display: frame?.owner === owner ? frame.turns : null, start, cancel };
}

/** During a return the slider already shows zero. Step from the visible mark instead. */
export function takeOver(angle: number, turn: (to: number) => void) {
  return (event: import("react").KeyboardEvent<HTMLInputElement>) => {
    const from = Math.round(angle) % 360;
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      PageUp: 36,
      PageDown: -36,
      Home: -from,
      End: 359 - from,
    };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    turn(Math.min(359, Math.max(0, from + steps[event.key])));
  };
}
