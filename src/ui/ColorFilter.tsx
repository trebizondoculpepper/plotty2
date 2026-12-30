import { useRef, useState } from "react";
import { Popover } from "react-aria-components/Popover";
import type { Color } from "../model/story.ts";
import { LABELS, nameOfLabel } from "../theme/palettes.ts";
import styles from "./ColorFilter.module.css";
import menu from "./SceneMenu.module.css";

interface ColorFilterProps {
  /** What it filters, such as "scenes". */
  readonly things: string;
  /** The colour that the author gave each of them, or null. */
  readonly colors: readonly (Color | null)[];
  readonly chosen: Color | null;
  readonly onChoose: (color: Color | null) => void;
  /** What becomes of the others. Left out where another line says what is filtered. */
  readonly others?: "dimmed" | "left out";
}

/** A button that opens the labels in use, to choose the things that have one of them. */
export function ColorFilter({ things, colors, chosen, onChoose, others }: ColorFilterProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  /** The dialog that the button is in. Nothing outside an open one can be used. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  const many = (color: Color) => colors.filter((each) => each === color).length;
  // The chosen one stays when nothing has it any more, for example after Undo.
  const offered = LABELS.colors.filter(({ color }) => color === chosen || many(color) > 0);
  if (offered.length === 0) return null;
  const name = chosen === null ? "" : `: ${nameOfLabel(chosen)}`;

  function choose(color: Color | null) {
    onChoose(color);
    setIsOpen(false);
  }

  return (
    <div className={styles.filter}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Filter by colour${name}, ${things}`}
        onClick={({ currentTarget }) => {
          setDialog(currentTarget.closest("dialog") ?? undefined);
          setIsOpen(true);
        }}
      >
        {chosen !== null && (
          <span aria-hidden="true" className={styles.swatch} style={{ background: chosen }} />
        )}
        Filter by colour{name}
      </button>
      {others && (
        <output>
          {chosen !== null &&
            `${many(chosen)} of ${colors.length} ${things} coloured ${nameOfLabel(chosen)}, others ${others}`}
        </output>
      )}
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={button}
        UNSTABLE_portalContainer={dialog}
        aria-label={`Colours of the ${things}`}
        className={menu.popover}
      >
        <div className={styles.colors}>
          <button type="button" aria-pressed={chosen === null} onClick={() => choose(null)}>
            <span aria-hidden="true" className={styles.on}>
              {chosen === null && "✓"}
            </span>
            All colours
          </button>
          {offered.map(({ name: label, color }) => (
            <button
              key={color}
              type="button"
              aria-pressed={color === chosen}
              onClick={() => choose(color)}
            >
              <span aria-hidden="true" className={styles.on}>
                {color === chosen && "✓"}
              </span>
              <span aria-hidden="true" className={styles.swatch} style={{ background: color }} />
              {label}, {many(color)}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}
