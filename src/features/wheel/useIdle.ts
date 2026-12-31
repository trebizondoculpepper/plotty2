import { useEffect, useRef, useState, type RefObject } from "react";

/** How long after its last use, in milliseconds. */
const AFTER = 5000;

/**
 * Whether a part of the page was left alone for a while. The pointer over it, the focus of the keys in
 * it and a press that is held count as use for as long as they last, and so does each change of what
 * it sets, such as with a drag somewhere else.
 */
export function useIdle(part: RefObject<HTMLElement | null>, setting: unknown): boolean {
  const [isIdle, setIsIdle] = useState(false);
  const onUse = useRef<(() => void) | null>(null);

  useEffect(() => {
    const element = part.current;
    if (!element) return undefined;
    const listening = new AbortController();
    const { signal } = listening;
    let timer = 0;
    /** The pointer is down somewhere on the page, here or not. */
    let press: { isUse: boolean } | null = null;
    let isOver = false;

    /** What ends any of these calls `wake`, and with that begins the time again. */
    const isInUse = () =>
      isOver || press?.isUse === true || element.querySelector(":focus-visible") !== null;
    const wake = () => {
      setIsIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!isInUse()) setIsIdle(true);
      }, AFTER);
    };
    const release = () => {
      const wasUse = press?.isUse === true;
      press = null;
      if (wasUse) wake();
    };

    const begin = ({ target }: PointerEvent) => {
      press = { isUse: target instanceof Node && element.contains(target) };
    };
    window.addEventListener("pointerdown", begin, { capture: true, signal });
    window.addEventListener("pointerup", release, { capture: true, signal });
    window.addEventListener("pointercancel", release, { capture: true, signal });
    const turnOver = (isNow: boolean) => () => {
      isOver = isNow;
      wake();
    };
    element.addEventListener("pointerenter", turnOver(true), { signal });
    element.addEventListener("pointerleave", turnOver(false), { signal });
    for (const each of ["pointerdown", "keydown", "focusin", "focusout"])
      element.addEventListener(each, wake, { signal });
    onUse.current = () => {
      if (press) press.isUse = true;
      wake();
    };
    wake();
    return () => {
      listening.abort();
      window.clearTimeout(timer);
      onUse.current = null;
    };
  }, [part]);

  useEffect(() => onUse.current?.(), [setting]);
  return isIdle;
}
