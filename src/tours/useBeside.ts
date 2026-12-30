import { arrow, autoUpdate, computePosition, flip, hide, offset, shift } from "@floating-ui/dom";
import { useLayoutEffect, type RefObject } from "react";
import { targetOf } from "./usePresent.ts";

/** How far from what it is about, and from the edges of the window, in pixels. */
const AWAY = 12;
const EDGE = 8;

/**
 * Puts a message beside its target, and keeps it there while the page scrolls, grows or changes. It
 * always stays in sight, and points at the target while that is in sight too.
 *
 * @param selector of the target, or null for a message that stands above the bar.
 * @param below how much at the bottom of the window belongs to something else.
 */
export function useBeside(
  selector: string | null,
  message: RefObject<HTMLElement | null>,
  pointer: RefObject<HTMLElement | null>,
  below: number,
): void {
  useLayoutEffect(() => {
    const own = message.current;
    const tip = pointer.current;
    if (!own || !tip) return undefined;
    // React can draw another in its place, so each time the one that is there now counts.
    const target = {
      getBoundingClientRect: () =>
        selector === null
          ? new DOMRect(document.documentElement.clientWidth / 2, window.innerHeight - below)
          : (targetOf(selector) ?? own).getBoundingClientRect(),
      contextElement: (selector === null ? null : targetOf(selector)) ?? undefined,
    };
    const padding = { top: EDGE, left: EDGE, right: EDGE, bottom: EDGE + below };
    let isOn = true;
    const place = async () => {
      if (selector !== null && !targetOf(selector)) return;
      const { x, y, placement, middlewareData } = await computePosition(target, own, {
        strategy: "fixed",
        placement: "top",
        middleware: [
          offset(AWAY),
          flip({ padding, fallbackPlacements: ["bottom", "right", "left"] }),
          shift({ padding, crossAxis: true }),
          arrow({ element: tip, padding: 10 }),
          hide({ padding: { bottom: below } }),
        ],
      });
      if (!isOn) return;
      own.style.left = `${x}px`;
      own.style.top = `${y}px`;
      own.dataset.placement = placement.split("-")[0];
      tip.style.left = middlewareData.arrow?.x === undefined ? "" : `${middlewareData.arrow.x}px`;
      tip.style.top = middlewareData.arrow?.y === undefined ? "" : `${middlewareData.arrow.y}px`;
      tip.hidden = selector === null || (middlewareData.hide?.referenceHidden ?? false);
    };
    const stop = autoUpdate(target, own, () => void place());
    return () => {
      isOn = false;
      stop();
    };
  }, [selector, message, pointer, below]);
}
