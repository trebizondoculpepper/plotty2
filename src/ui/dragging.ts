import {
  AutoScroller,
  Cursor,
  Feedback,
  PointerActivationConstraints,
  PointerSensor,
  PreventSelection,
} from "@dnd-kit/dom";
import type { DragEndEvent, DragMoveEvent } from "@dnd-kit/react";

const { Delay, Distance } = PointerActivationConstraints;

/** Less than this, in pixels, is a click. */
const CLICK = 6;

/** Marks what a finger can drag by, since elsewhere it scrolls and opens the menu. */
export const GRIP = { "data-grip": true };

/** Drags by a grip, or with a mouse by the whole thing if that has no grip of its own. */
export const BY_GRIP = [
  PointerSensor.configure({
    activationConstraints: () => [new Distance({ value: CLICK })],
    preventActivation: ({ pointerType, target }) =>
      pointerType === "touch" && !(target instanceof Element && target.closest("[data-grip]")),
  }),
];

/** Drags the thing itself. A finger holds it for a moment first, since otherwise it scrolls. */
export const BY_ITSELF = [
  PointerSensor.configure({
    activationConstraints: ({ pointerType }) =>
      pointerType === "touch"
        ? [new Delay({ value: 250, tolerance: 5 })]
        : [new Distance({ value: CLICK })],
  }),
];

// Not the one that tells screen readers to drag with keys, since other keys do that here.
export const PLUGINS = [AutoScroller, Cursor, Feedback, PreventSelection];

/** The library is a moment behind the pointer, and a quick drop would land in the last place. */
export function pointerIn({ operation, nativeEvent }: DragMoveEvent | DragEndEvent) {
  if (nativeEvent instanceof PointerEvent) {
    return { x: nativeEvent.clientX, y: nativeEvent.clientY };
  }
  return operation.position.current;
}
