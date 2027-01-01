import { useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Popover } from "react-aria-components/Popover";
import type { Color } from "../model/story.ts";
import styles from "./Filters.module.css";
import menu from "./SceneMenu.module.css";
import { count } from "./words.ts";

/** One way to narrow down a list, of which one choice at most is on. */
interface Filter {
  /** What it goes by, such as "Type". */
  readonly name: string;
  /** What is chosen while it is off, such as "All types". */
  readonly all: string;
  readonly choices: readonly Choice[];
  /** The id of the choice that is on. */
  readonly chosen: string | null;
  readonly onChoose: (id: string | null) => void;
}

/** One with a list of its own, in which several can be on. */
interface OwnFilter {
  readonly name: string;
  /** What is on, as short as possible, or null while nothing is. */
  readonly on: string | null;
  /** All that is on, where `on` doesn't say it. */
  readonly details?: string;
  readonly list: ReactNode;
  readonly onClear: () => void;
}

interface Choice {
  readonly id: string;
  readonly name: string;
  /** How many things it is true of. */
  readonly number: number;
  /** For a swatch beside the name. */
  readonly color?: Color;
}

interface Chip {
  readonly name: string;
  readonly words: string;
  readonly details?: string;
  readonly color?: Color;
  readonly clear: () => void;
}

interface FiltersProps {
  /** One of the things that are filtered, such as "tag". */
  readonly thing: string;
  readonly filters: readonly (Filter | OwnFilter)[];
  /** For when something else opens it too. Without it, only the button does. */
  readonly opening?: {
    readonly isOpen: boolean;
    readonly onOpen: (isOpen: boolean) => void;
    readonly button: RefObject<HTMLButtonElement | null>;
  };
}

/** What its chip says and does, or null while it is off. */
function chipOf(filter: Filter | OwnFilter): Chip | null {
  const { name } = filter;
  if ("list" in filter) {
    const { on, details, onClear } = filter;
    return on === null ? null : { name, words: on, details, clear: onClear };
  }
  const choice = filter.choices.find(({ id }) => id === filter.chosen);
  return choice
    ? { name, words: choice.name, color: choice.color, clear: () => filter.onChoose(null) }
    : null;
}

/** A button that opens all filters of a list, and a chip for each that is on, which takes it off. */
export function Filters({ thing, filters, opening }: FiltersProps) {
  const ownButton = useRef<HTMLButtonElement>(null);
  const button = opening?.button ?? ownButton;
  const chips = useRef<HTMLUListElement>(null);
  const [isOwnOpen, setIsOwnOpen] = useState(false);
  const isOpen = opening?.isOpen ?? isOwnOpen;
  const setIsOpen = opening?.onOpen ?? setIsOwnOpen;
  /** The dialog that the button is in. Nothing outside an open one can be used. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  const on = filters.flatMap((filter) => chipOf(filter) ?? []);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={({ currentTarget }) => {
          setDialog(currentTarget.closest("dialog") ?? undefined);
          setIsOpen(true);
        }}
      >
        Filters{on.length > 0 && ` (${on.length})`} <span aria-hidden="true">▾</span>
      </button>
      {on.length > 0 && (
        <ul ref={chips} aria-label="Filters that are on" className={styles.chips}>
          {on.map(({ name, words, details, color, clear }, at) => (
            <li key={name}>
              <button
                type="button"
                aria-label={`Remove filter ${name}: ${words}${details === undefined ? "" : `, ${details}`}`}
                title={details}
                onClick={() => {
                  // Before this one is gone, and the focus with it.
                  const next = chips.current?.children[at + 1]?.querySelector("button");
                  (next ?? button.current)?.focus();
                  clear();
                }}
              >
                <Swatch color={color} />
                {name}: {words}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        triggerRef={button}
        placement="bottom start"
        UNSTABLE_portalContainer={dialog}
        aria-label="Filters"
        className={menu.popover}
      >
        <Groups thing={thing} filters={filters} />
      </Popover>
    </>
  );
}

function Groups({ thing, filters }: Pick<FiltersProps, "thing" | "filters">) {
  const groups = useRef<HTMLDivElement>(null);
  const names = useId();
  useLayoutEffect(() => {
    // A list of its own may have taken it already.
    if (groups.current?.contains(document.activeElement)) return;
    groups.current?.querySelector<HTMLElement>("input:checked")?.focus();
  }, []);
  return (
    <div ref={groups} className={styles.groups}>
      {filters.map((filter) => (
        <fieldset key={filter.name}>
          <legend>{filter.name}</legend>
          {"list" in filter ? filter.list : <Choices thing={thing} group={names} {...filter} />}
        </fieldset>
      ))}
    </div>
  );
}

function Choices(props: Filter & { readonly thing: string; readonly group: string }) {
  const { name, all, choices, chosen, onChoose, thing, group: names } = props;
  return (
    <>
      <label>
        <input
          type="radio"
          name={`${names}-${name}`}
          checked={chosen === null}
          onChange={() => onChoose(null)}
        />
        {all}
      </label>
      {choices.map(({ id, name: words, number, color }) => (
        <label key={id}>
          <input
            type="radio"
            name={`${names}-${name}`}
            aria-label={`${words}, ${count(number, thing)}`}
            checked={id === chosen}
            onChange={() => onChoose(id)}
          />
          <Swatch color={color} />
          {words} ({number})
        </label>
      ))}
    </>
  );
}

function Swatch({ color }: Pick<Choice, "color">) {
  if (color === undefined) return null;
  return <span aria-hidden="true" className={styles.swatch} style={{ background: color }} />;
}
