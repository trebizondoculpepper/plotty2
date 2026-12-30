import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Guide } from "../../guides/guide.ts";
import type { Stages } from "./useStages.ts";
import styles from "./Wheel.module.css";

interface StageHintProps {
  readonly guide: Guide;
  readonly stages: Stages;
  readonly drawing: RefObject<SVGSVGElement | null>;
}

/** What a stage is for, beside its words in the hub. A screen reader gets it with the stage. */
export function StageHint({ guide, stages, drawing }: StageHintProps) {
  const { hinted, stay, leave } = stages;
  const card = useRef<HTMLDivElement>(null);
  const stage = hinted && guide.stages[hinted.stage];
  // Every time, since the wheel can have been turned.
  useLayoutEffect(() => {
    const own = card.current;
    const area = own?.offsetParent?.getBoundingClientRect();
    const words = drawing.current?.querySelector(`[data-stage="${hinted?.stage}"] [data-shape]`);
    const at = words?.getBoundingClientRect();
    const wheel = drawing.current?.getBoundingClientRect();
    if (!own || !area || !at || !wheel) return;
    const { offsetWidth: width, offsetHeight: height } = own;
    const x = at.left + at.width / 2 - (wheel.left + wheel.width / 2);
    const y = at.top + at.height / 2 - (wheel.top + wheel.height / 2);
    // Away from the middle, so that the other stages stay in sight.
    const isBeside = Math.abs(x) > Math.abs(y);
    const left = x < 0 ? at.left - (isBeside ? width : width - at.width) : at.left;
    const top = isBeside ? at.top + (at.height - height) / 2 : y < 0 ? at.top - height : at.bottom;
    const right = document.documentElement.clientWidth - width - 8;
    const beside = isBeside && x > 0 ? at.right : left;
    own.style.left = `${Math.max(8, Math.min(beside, right)) - area.left}px`;
    own.style.top = `${top - area.top}px`;
  });
  if (!stage) return null;
  return (
    <div
      ref={card}
      aria-hidden="true"
      data-hint
      data-by={hinted.by}
      className={styles.hint}
      onPointerEnter={stay}
      onPointerLeave={leave}
    >
      <div data-part="preview">
        <strong>{stage.name}</strong>
        <p>{stage.hint}</p>
      </div>
    </div>
  );
}
