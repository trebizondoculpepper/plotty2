import { useLayoutEffect } from "react";

/**
 * Makes the page longer where the bar would cover the end of it, so that everything can be scrolled
 * out from under it. That room stays until another view opens, since taking it away could move the
 * page.
 *
 * @param height of the bar, in pixels, or 0 without one.
 */
export function useRoomBelow(height: number, view: string | undefined): void {
  useLayoutEffect(() => {
    if (height === 0) return undefined;
    const makeRoom = () => {
      const end = document.body.getBoundingClientRect().bottom + window.scrollY;
      if (end > window.innerHeight - height) document.body.style.paddingBottom = `${height + 16}px`;
    };
    makeRoom();
    window.addEventListener("resize", makeRoom);
    return () => window.removeEventListener("resize", makeRoom);
  }, [height, view]);
  useLayoutEffect(
    () => () => {
      document.body.style.paddingBottom = "";
    },
    [view],
  );
}
