import { useEffect, useRef, useState, type RefObject } from "react";

/** How far below the top of the page a scene stands after the contents went to it. */
const START = 24;

/**
 * The scene that is being read, for as long as somebody wants to know. `go` scrolls to another,
 * and says whether it is in the text.
 */
export function useRead(page: RefObject<HTMLElement | null>, top: number, isOn: boolean) {
  const [read, setRead] = useState<string | null>(null);
  /** Where the page is after `go`. Near its end, the scene may not get to the top. */
  const settled = useRef(-1);

  useEffect(() => {
    if (!isOn) return undefined;
    const look = () => {
      if (window.scrollY === settled.current) return;
      settled.current = -1;
      const scenes = page.current?.querySelectorAll<HTMLElement>("[data-reads]") ?? [];
      // The first that ends below the line. A long story has too many to look at each.
      let [low, high] = [0, scenes.length - 1];
      while (low < high) {
        const half = (low + high) >> 1;
        if (scenes[half].getBoundingClientRect().bottom > top + START + 1) high = half;
        else low = half + 1;
      }
      setRead(scenes[low]?.dataset.reads ?? null);
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, [page, top, isOn]);

  function go(id: string): boolean {
    const scene = page.current?.querySelector(`[data-reads="${CSS.escape(id)}"]`);
    if (!scene) return false;
    scene.scrollIntoView({ block: "start", behavior: "instant" });
    settled.current = window.scrollY;
    setRead(id);
    return true;
  }

  return [read, go] as const;
}
