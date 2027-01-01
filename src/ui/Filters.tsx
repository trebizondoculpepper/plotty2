import { useId, useLayoutEffect, useRef, useState } from "react";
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

interface Choice {
  readonly id: string;
  readonly name: string;
  /** How many things it is true of. */
  readonly number: number;
  /** For a swatch beside the name. */
  readonly color?: Color;
}

interface FiltersProps {
  /** One of the things that are filtered, such as "tag". */
  readonly thing: string;
  readonly filters: readonly Filter[];
}

/** A button that opens all filters of a list, and a chip for each that is on, which takes it off. */
export function Filters({ thing, filters }: FiltersProps) {
  const button = useRef<HTMLButtonElement>(null);
  const chips = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  /** The dialog that the button is in. Nothing outside an open one can be used. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  const on = filters.flatMap((filter) => {
    const choice = filter.choices.find(({ id }) => id === filter.chosen);
    return choice ? [{ filter, choice }] : [];
  });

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
          {on.map(({ filter, choice }, at) => (
            <li key={filter.name}>
              <button
                type="button"
                aria-label={`Remove filter ${filter.name}: ${choice.name}`}
                onClick={() => {
                  // Before this one is gone, and the focus with it.
                  const next = chips.current?.children[at + 1]?.querySelector("button");
                  (next ?? button.current)?.focus();
                  filter.onChoose(null);
                }}
              >
                <Swatch color={choice.color} />
                {filter.name}: {choice.name}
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

function Groups({ thing, filters }: FiltersProps) {
  const groups = useRef<HTMLDivElement>(null);
  const names = useId();
  useLayoutEffect(() => {
    groups.current?.querySelector<HTMLElement>("input:checked")?.focus();
  }, []);
  return (
    <div ref={groups} className={styles.groups}>
      {filters.map(({ name, all, choices, chosen, onChoose }) => (
        <fieldset key={name}>
          <legend>{name}</legend>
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
        </fieldset>
      ))}
    </div>
  );
}

function Swatch({ color }: Pick<Choice, "color">) {
  if (color === undefined) return null;
  return <span aria-hidden="true" className={styles.swatch} style={{ background: color }} />;
}
