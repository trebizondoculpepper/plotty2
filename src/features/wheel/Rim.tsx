import { useEffect, useRef, type PointerEvent } from "react";
import { bandPath, middleOf, onCircle, type Band } from "./geometry.ts";
import styles from "./Wheel.module.css";

interface RimProps {
  /** What it turns, in words. */
  readonly turns: string;
  /** What is drawn of it. */
  readonly band?: Band;
  /** Where it can be held. That is more than what is drawn, for fingers. */
  readonly reach: Band;
  /** In degrees. */
  readonly turn: number;
  readonly onTurn: (turn: number) => void;
}

/** The marks on the rim. */
const MARKS = 72;

/**
 * A ring that turns a part of a wheel, or all of it, while a pointer holds it. The sliders and the
 * buttons do the same by name and with the keys, so this one has no name of its own.
 */
export function Rim({ turns, band, reach, turn, onTurn }: RimProps) {
  /** The pointer that holds it, and how much further than the pointer the wheel is turned. */
  const held = useRef<{ readonly pointer: number; readonly ahead: number } | null>(null);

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
        held.current = { pointer: event.pointerId, ahead: turn - angle };
      }}
      onPointerMove={(event) => {
        if (held.current?.pointer !== event.pointerId) return;
        const angle = angleOf(event);
        if (angle !== null) onTurn(onCircle(angle + held.current.ahead));
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
      // On the space around the scenes, a click would end the selection.
      onClick={(event) => event.stopPropagation()}
    >
      <title>{`Drag to turn ${turns}`}</title>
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
