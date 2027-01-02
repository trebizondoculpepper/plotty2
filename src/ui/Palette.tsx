import { useRef, useState, type KeyboardEvent } from "react";
import type { Color } from "../model/story.ts";
import { textOn } from "../theme/colors.ts";
import type { NamedColor, Table } from "../theme/palettes.ts";
import styles from "./Palette.module.css";
import { Tip } from "./Tip.tsx";

export interface PaletteProps {
  /** Says what a click will change, or what to do first. Left out where that is plain. */
  readonly heading?: string;
  /** The words for no colour. */
  readonly none: string;
  readonly named?: readonly NamedColor[];
  readonly table: Table;
  /** What the table is called. */
  readonly label?: string;
  /** The one that is on. Null is no colour, and undefined is several. */
  readonly color: string | null | undefined;
  readonly onPick: (color: Color | null) => void;
}

/** The colours to choose from. `Tab` reaches one in the table, and the arrow keys the others. */
export function Palette(props: PaletteProps) {
  const { heading, none, named = [], table, label = "More colours", color, onPick } = props;
  const area = useRef<HTMLFieldSetElement>(null);
  const [reached, setReached] = useState<number | null>(null);
  const { colors: all, columns } = table;
  const stop =
    reached ??
    Math.max(
      0,
      all.findIndex((each) => each.color === color),
    );
  const name = [...named, ...all].find((each) => each.color === color)?.name;
  const now =
    color === null
      ? none
      : color === undefined
        ? "Several colours"
        : `Colour: ${name ?? "another one"}`;

  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const by = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -columns,
      ArrowDown: columns,
      Home: -(stop % columns),
      End: columns - 1 - (stop % columns),
    }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    if (all[stop + by] === undefined) return;
    setReached(stop + by);
    area.current?.querySelectorAll("button")[stop + by]?.focus();
  }

  const swatch = ({ name, color: each }: NamedColor) => ({
    type: "button" as const,
    "aria-label": name,
    "aria-pressed": each === color,
    style: { background: each, color: textOn(each) },
    onClick: () => onPick(each),
    children: each === color ? "✓" : null,
  });
  return (
    <div className={styles.palette}>
      {heading !== undefined && <output>{heading}</output>}
      <output>{now}</output>
      <div className={styles.named}>
        <button type="button" data-first aria-pressed={color === null} onClick={() => onPick(null)}>
          {none}
        </button>
        {named.map((each) => (
          <Tip key={each.name}>
            {/* oxlint-disable-next-line react/button-has-type -- it is in the properties */}
            <button {...swatch(each)} />
          </Tip>
        ))}
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- its buttons take the keys */}
      <fieldset
        ref={area}
        aria-label={label}
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(24px, 1fr))` }}
        className={styles.table}
        onKeyDown={onKeyDown}
      >
        {all.map((each, i) => (
          <Tip key={each.name}>
            {/* oxlint-disable-next-line react/button-has-type -- it is in the properties */}
            <button
              {...swatch(each)}
              tabIndex={i === stop ? 0 : -1}
              onFocus={() => setReached(i)}
            />
          </Tip>
        ))}
      </fieldset>
    </div>
  );
}
