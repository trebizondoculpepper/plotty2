// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Guide } from "../../guides/guide.ts";
import { wordsOf } from "./guideWords.ts";
import type { Place, Stages } from "./useStages.ts";
import styles from "./Wheel.module.css";

interface HubLayerProps {
  readonly guide: Guide;
  readonly layer: Place["layer"];
  readonly stages: Stages;
  /** The word at this place, and with `data-shape` what its hint stands beside. */
  readonly draw: (at: number) => ReactNode;
}

const NAMES = { stages: "Stages", concepts: "Concepts" };

/** The stages or the concepts of a guide in the hub. Each shows its hint, and opens its note. */
export function HubLayer({ guide, layer, stages, draw }: HubLayerProps) {
  const id = useId();
  const [last, setLast] = useState(0);
  const words = wordsOf(guide, layer);
  // Another guide can have fewer.
  const entry = Math.min(last, words.length - 1);

  function onKeyDown(event: KeyboardEvent<SVGGElement>, at: number) {
    const { key, currentTarget, metaKey, ctrlKey, altKey } = event;
    if (metaKey || ctrlKey || altKey) return;
    if (key === "Enter" || key === " ") {
      // Otherwise the page scrolls.
      event.preventDefault();
      stages.show({ layer, at });
      return;
    }
    const { length } = words;
    const to = {
      ArrowRight: (at + 1) % length,
      ArrowDown: (at + 1) % length,
      ArrowLeft: (at + length - 1) % length,
      ArrowUp: (at + length - 1) % length,
      Home: 0,
      End: length - 1,
    }[key];
    if (to === undefined) return;
    event.preventDefault();
    const next = currentTarget.parentElement?.children.item(to);
    if (next instanceof SVGElement) next.focus();
  }

  if (words.length === 0) return null;
  return (
    <g role="toolbar" aria-label={`${NAMES[layer]} of ${guide.name}`}>
      {words.map(({ name, hint }, i) => (
        <g
          key={name}
          role="button"
          aria-label={name}
          aria-haspopup="dialog"
          aria-describedby={`${id}-${i}`}
          tabIndex={i === entry ? 0 : -1}
          {...{ [`data-${layer}`]: i }}
          className={styles.stage}
          onClick={() => stages.show({ layer, at: i })}
          onKeyDown={(event) => onKeyDown(event, i)}
          onFocus={({ currentTarget }) => {
            setLast(i);
            if (currentTarget.matches(":focus-visible")) stages.hint({ layer, at: i, by: "keys" });
          }}
          onBlur={stages.blur}
          onPointerEnter={({ pointerType, buttons }) => {
            if (pointerType !== "touch" && buttons === 0)
              stages.hint({ layer, at: i, by: "pointer" });
          }}
          onPointerLeave={stages.leave}
        >
          <desc id={`${id}-${i}`}>{hint}</desc>
          {draw(i)}
        </g>
      ))}
    </g>
  );
}
