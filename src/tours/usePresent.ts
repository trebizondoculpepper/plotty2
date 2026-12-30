import { useEffect, useState } from "react";
import type { Tour } from "./tours.ts";

/** The first thing on the page that a message is about, unless it is hidden. */
export function targetOf(selector: string): Element | null {
  const found = [...document.querySelectorAll(selector)];
  return found.find((element) => element.checkVisibility() && hasSize(element)) ?? null;
}

function hasSize(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 && height > 0;
}

/** The ids of the messages whose target is on the page now. None while a dialog has everything else wait. */
export function usePresent(tours: readonly Tour[]): readonly string[] {
  const [present, setPresent] = useState<readonly string[]>([]);
  useEffect(() => {
    let waiting = 0;
    const look = () => {
      waiting = 0;
      const isWaiting = document.querySelector("dialog[open]") !== null;
      const now = isWaiting
        ? []
        : tours.flatMap(({ messages }) =>
            messages
              .filter(({ target }) => target !== null && targetOf(target))
              .map(({ id }) => id),
          );
      setPresent((last) => (last.join(" ") === now.join(" ") ? last : now));
    };
    // Once for all that changes together.
    const soon = () => {
      if (waiting === 0) waiting = requestAnimationFrame(look);
    };
    soon();
    const changes = new MutationObserver(soon);
    changes.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["open", "hidden"],
    });
    window.addEventListener("resize", soon);
    return () => {
      changes.disconnect();
      window.removeEventListener("resize", soon);
      cancelAnimationFrame(waiting);
    };
  }, [tours]);
  return present;
}
