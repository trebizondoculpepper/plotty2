import { useEffect, useRef, type PointerEvent } from "react";
import { bandPath, middleOf, onCircle, type Band } from "./geometry.ts";
import styles from "./Wheel.module.css";

/** A drag of a ring that has begun. */
export interface Hold {
  /** How far the pointer has gone round since then, in degrees. */
  readonly turnBy: (by: number) => void;
  /** Puts back what it turned. */
  readonly cancel: () => void;
  /** It was let go, after it had turned something. */
  readonly onDone?: () => void;
}

interface RimProps {
  /** What it turns, in words. */
  readonly turns: string;
  /** What is drawn of it. */
  readonly band?: Band;
  /** Where it can be held. That is more than what is drawn, for fingers. */
  readonly reach: Band;
  /** Said where it does more with Shift. */
  readonly withShift?: string;
  /** In degrees. */
  readonly turn: number;
  readonly onHold: (withShift: boolean) => Hold;
}

/** The marks on the rim. */
const MARKS = 72;

/**
 * A ring that turns a part of a wheel, or all of it, while a pointer holds it. The sliders and the
 * buttons do the same by name and with the keys, so this one has no name of its own.
 */
export function Rim({ turns, withShift, band, reach, turn, onHold }: RimProps) {
  /** The pointer that holds it, and where it was round the centre at first. */
  const held = useRef<
    (Hold & { readonly pointer: number; readonly from: number; hasTurned: boolean }) | null
  >(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !held.current) return;
      // It is only about the drag, and not about what is selected or open.
      event.preventDefault();
      event.stopImmediatePropagation();
      held.current.cancel();
      held.current = null;
    };
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true });
  }, []);

  const rim = useRef<SVGGElement>(null);
  useEffect(() => {
    const element = rim.current;
    if (!element) return undefined;
    // A finger would scroll the page. Chrome takes no notice of `touch-action` in a drawing. Two
    // fingers still zoom.
    const stay = (event: TouchEvent) => {
      if (event.touches.length === 1 && event.cancelable) event.preventDefault();
    };
    element.addEventListener("touchmove", stay, { passive: false });
    return () => element.removeEventListener("touchmove", stay);
  }, []);

  function letGo({ pointerId }: PointerEvent) {
    if (held.current?.pointer === pointerId) held.current = null;
  }

  const apart = 360 / MARKS;
  return (
    <g
      ref={rim}
      aria-hidden="true"
      data-rim={turns}
      className={styles.rim}
      onPointerDown={(event) => {
        if (event.button !== 0 || held.current) return;
        const angle = angleOf(event);
        if (angle === null) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        held.current = {
          ...{ pointer: event.pointerId, from: angle, hasTurned: false },
          ...onHold(event.shiftKey),
        };
      }}
      onPointerMove={(event) => {
        if (held.current?.pointer !== event.pointerId) return;
        const angle = angleOf(event);
        // A pointer that only rests turns nothing, and one that comes back does.
        if (angle === null || (angle === held.current.from && !held.current.hasTurned)) return;
        held.current.hasTurned = true;
        held.current.turnBy(angle - held.current.from);
      }}
      onPointerUp={(event) => {
        const now = held.current;
        letGo(event);
        if (now?.pointer === event.pointerId && now.hasTurned) now.onDone?.();
      }}
      onPointerCancel={(event) => {
        if (held.current?.pointer === event.pointerId) held.current.cancel();
        letGo(event);
      }}
      onLostPointerCapture={letGo}
      // With Shift the browser would select the words up to here.
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      // On the space around the scenes, a click would end the selection.
      onClick={(event) => event.stopPropagation()}
    >
      <title>{`Drag to turn ${turns}${withShift ? `. ${withShift}` : ""}`}</title>
      <path data-reach="" d={bandPath(reach)} fillRule="evenodd" fill="transparent" />
      {band && (
        <>
          <path d={bandPath(band)} fillRule="evenodd" className={styles.rimBand} />
          <circle
            r={middleOf(band)}
            pathLength={360}
            strokeWidth={(band.outer - band.inner) / 2}
            strokeDasharray={`0.4 ${apart - 0.4}`}
            transform={`rotate(${turn})`}
            className={styles.rimMarks}
          />
        </>
      )}
    </g>
  );
}

/** The direction of a pointer from the centre of the wheel, in degrees from the top. */
function angleOf({ currentTarget, clientX, clientY }: PointerEvent<SVGGElement>): number | null {
  const toWindow = currentTarget.getScreenCTM();
  if (!toWindow) return null;
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(toWindow.inverse());
  return onCircle((Math.atan2(x, -y) * 180) / Math.PI);
}
