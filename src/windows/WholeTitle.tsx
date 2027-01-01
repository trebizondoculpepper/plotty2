import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { onSkinChange } from "../theme/skins.ts";
import { shortened } from "./shortened.ts";
import styles from "./WholeTitle.module.css";

/**
 * A title on two lines at most. A longer one is cut in the middle, since names that are alike often
 * differ at the end. A screen reader has the whole of it.
 */
export function WholeTitle({ children: title }: { readonly children: string }) {
  const whole = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState<string | null>(null);

  useLayoutEffect(() => {
    const box = whole.current;
    if (!box) return undefined;
    const measure = () => {
      const fits = (words: string) => {
        box.textContent = words;
        return box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth;
      };
      const next = shortened(title, fits);
      box.textContent = title;
      // Before the page is drawn, or the title would show cut off for a moment.
      flushSync(() => setCut(next === title ? null : next));
    };
    // It calls once at the start, and again when the window or the letters get another size.
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    // Another skin can have wider letters in a box of the same size.
    const stop = onSkinChange(measure);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [title]);

  return (
    <span className={styles.title} data-cut={cut !== null || undefined}>
      <span ref={whole} className={styles.whole}>
        {title}
      </span>
      {cut !== null && (
        <span aria-hidden="true" className={styles.cut}>
          {cut}
        </span>
      )}
    </span>
  );
}
