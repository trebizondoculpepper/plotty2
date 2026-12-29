import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import {
  SHEET,
  widthOf,
  withPoint,
  type Point,
  type Stroke,
  type Tool,
} from "../../model/drawing.ts";

/** What the author draws with. It isn't a part of the story. */
export interface Pen {
  readonly tool: Tool;
  readonly ink: number;
  /** Otherwise a finger scrolls the page. */
  readonly fingerDraws: boolean;
}

interface Live {
  readonly pointer: number;
  readonly pressures: readonly number[];
  readonly stroke: Stroke;
}

/** Draws strokes on a sheet with a mouse, a pencil or a finger. */
export function useDrawing(
  sheet: RefObject<SVGSVGElement | null>,
  { tool, ink, fingerDraws }: Pen,
  onStroke: (stroke: Stroke) => void,
) {
  const [shown, setShown] = useState<Stroke | null>(null);
  /** The same, but at once, since several events can come before the page is drawn again. */
  const live = useRef<Live | null>(null);

  useEffect(() => {
    // While a line is drawn, neither a finger nor a pencil scrolls the page.
    const keep = (event: TouchEvent) => {
      if (live.current) event.preventDefault();
    };
    const element = sheet.current;
    element?.addEventListener("touchstart", keep, { passive: false });
    element?.addEventListener("touchmove", keep, { passive: false });
    return () => {
      element?.removeEventListener("touchstart", keep);
      element?.removeEventListener("touchmove", keep);
    };
  }, [sheet]);

  function show(next: Live | null) {
    live.current = next;
    setShown(next && next.stroke);
  }

  function follow(from: Live, events: readonly globalThis.PointerEvent[]) {
    let { pressures } = from;
    let { points } = from.stroke;
    for (const event of events) {
      points = withPoint(points, onSheet(sheet.current, event));
      // Only a pencil feels it. A mouse always says a half.
      if (event.pointerType === "pen") pressures = [...pressures, event.pressure];
    }
    const width = widthOf(tool, pressures);
    show({ ...from, pressures, stroke: { ...from.stroke, points, width } });
  }

  function drop({ pointerId }: PointerEvent) {
    if (live.current?.pointer === pointerId) show(null);
  }

  return {
    live: shown,
    handlers: {
      onPointerDown(event: PointerEvent<SVGSVGElement>) {
        const { pointerId, pointerType, button, isPrimary, currentTarget, nativeEvent } = event;
        if (live.current || button !== 0 || !isPrimary) return;
        if (pointerType === "touch" && !fingerDraws) return;
        currentTarget.setPointerCapture(pointerId);
        const stroke = { tool, ink: tool === "eraser" ? 0 : ink, width: 0, points: [] };
        follow({ pointer: pointerId, pressures: [], stroke }, [nativeEvent]);
      },
      onPointerMove({ pointerId, nativeEvent }: PointerEvent) {
        if (live.current?.pointer !== pointerId) return;
        // The browser puts together what came since the last time.
        const all = nativeEvent.getCoalescedEvents();
        follow(live.current, all.length > 0 ? all : [nativeEvent]);
      },
      onPointerUp({ pointerId }: PointerEvent) {
        if (live.current?.pointer !== pointerId) return;
        const { stroke } = live.current;
        show(null);
        onStroke(stroke);
      },
      onPointerCancel: drop,
      onLostPointerCapture: drop,
    },
  };
}

function onSheet(
  sheet: SVGSVGElement | null,
  { clientX, clientY }: { readonly clientX: number; readonly clientY: number },
): Point {
  const box = sheet?.getBoundingClientRect();
  if (!box) return { x: 0, y: 0 };
  return {
    x: ((clientX - box.left) / box.width) * SHEET.width,
    y: ((clientY - box.top) / box.height) * SHEET.height,
  };
}
