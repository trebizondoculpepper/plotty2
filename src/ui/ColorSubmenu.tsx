import { useState, type FocusEvent, type KeyboardEvent } from "react";
import { Menu, MenuItem, SubmenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import { isColor } from "../model/recolor.ts";
import type { Color } from "../model/story.ts";
import { textOn } from "../theme/colors.ts";
import { LABELS, nameOfLabel } from "../theme/palettes.ts";
import styles from "./ColorSubmenu.module.css";
import menuStyles from "./SceneMenu.module.css";

export interface ColorItem {
  readonly label: string;
  /** The words for no colour, which is the last choice. */
  readonly none: string;
  /** Null is no colour, and undefined is several. */
  readonly color: Color | null | undefined;
  readonly pick: (color: Color | null) => void;
}

interface ColorSubmenuProps {
  readonly item: ColorItem;
  /** Closes the whole menu. */
  readonly onClose: () => void;
}

const NONE = "none";
/** A window that is narrower, in pixels, has no room for the colours beside the menu. */
const BESIDE = 560;
const { colors: ALL, columns: COLUMNS } = LABELS;

/** An item of a menu that opens the 32 labels beside it. A click on one colours at once. */
export function ColorSubmenu({ item, onClose }: ColorSubmenuProps) {
  const { label, none, color, pick } = item;
  /** The colour under the pointer or with the focus, whose name shows. */
  const [reached, setReached] = useState<string | null>(null);
  // A resize closes the menu, so this can't get out of date.
  const [isNarrow] = useState(() => window.innerWidth < BESIDE);
  const now = color === undefined ? "several colours" : color === null ? none : nameOfLabel(color);

  /** The library knows only up and down in a list, and takes the left arrow to go back. */
  function onKeyDownCapture(event: KeyboardEvent<HTMLElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio]")];
    const at = items.findIndex((each) => each === event.target);
    if (at < 0) return;
    const next = nextOf(at, event.key);
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    items[next]?.focus();
  }

  return (
    <SubmenuTrigger>
      <MenuItem
        id={label}
        textValue={label}
        aria-label={`${label}: ${now}`}
        className={`${menuStyles.item} ${styles.opener}`}
      >
        {label}
        <span
          aria-hidden="true"
          data-none={color === null}
          data-several={color === undefined}
          style={{ background: color ?? undefined }}
          className={styles.now}
        />
        <span aria-hidden="true">▸</span>
      </MenuItem>
      <Popover placement={isNarrow ? "bottom start" : "end top"} className={menuStyles.popover}>
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- its items take the keys */}
        <div
          onKeyDownCapture={onKeyDownCapture}
          onFocus={({ target }: FocusEvent) => setReached(target.getAttribute("aria-label"))}
        >
          <Menu
            data-part="menu"
            selectionMode="single"
            selectedKeys={color === undefined ? [] : [color ?? NONE]}
            onAction={(key) => {
              const picked = String(key);
              pick(isColor(picked) ? picked : null);
              onClose();
            }}
            style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(24px, 28px))` }}
            className={styles.colors}
          >
            {ALL.map(({ name, color: each }) => (
              <MenuItem
                key={each}
                id={each}
                textValue={name}
                aria-label={name}
                style={{ background: each, color: textOn(each) }}
                className={styles.swatch}
              >
                {each === color ? "✓" : ""}
              </MenuItem>
            ))}
            <MenuItem
              id={NONE}
              textValue={none}
              aria-label={none}
              className={`${menuStyles.item} ${styles.none}`}
            >
              {color === null ? `✓ ${none}` : none}
            </MenuItem>
          </Menu>
          <p aria-hidden="true" className={styles.name}>
            {reached === none ? "\u00a0" : (reached ?? now)}
          </p>
        </div>
      </Popover>
    </SubmenuTrigger>
  );
}

/** Where a key goes from a colour, in rows with the choice of no colour below them. Null leaves the key to the library. */
function nextOf(at: number, key: string): number | null {
  const last = ALL.length;
  if (at === last) return key === "ArrowUp" ? last - (last % COLUMNS || COLUMNS) : null;
  const column = at % COLUMNS;
  if (key === "ArrowRight") return at + 1;
  if (key === "ArrowLeft") return column === 0 ? null : at - 1;
  if (key === "ArrowDown") return Math.min(at + COLUMNS, last);
  if (key === "ArrowUp") return at < COLUMNS ? last : at - COLUMNS;
  if (key === "Home") return at - column;
  if (key === "End") return Math.min(at - column + COLUMNS, last) - 1;
  return null;
}
