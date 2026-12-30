// The elements for lists to choose from would take the focus from the text.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useEffect, useRef, type KeyboardEvent } from "react";
import type { Suggestion } from "../model/findNames.ts";
import styles from "./RichTextEditor.module.css";
import type { NamedWords } from "./names.ts";

/** A tag as the boxes beside a text show it. */
export interface NamedTag {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

interface NameSwitchesProps {
  readonly words: string;
  /** The tags that the words can mean. */
  readonly tags: readonly NamedTag[];
  readonly linked: ReadonlySet<string>;
  readonly onTurn: (tag: string, on: boolean) => void;
}

/** What some words can mean, with a switch for each tag that the scene can have. */
export function NameSwitches({ words, tags, linked, onTurn }: NameSwitchesProps) {
  return (
    <fieldset aria-label={`Tag this scene for “${words}”`} className={styles.switches}>
      <p>“{words}”</p>
      {tags.map(({ id, name, type }) => (
        <button
          key={id}
          type="button"
          aria-pressed={linked.has(id)}
          onClick={() => onTurn(id, !linked.has(id))}
        >
          <span aria-hidden="true">{linked.has(id) ? "✓ " : "+ "}</span>
          {name}, {type}
        </button>
      ))}
    </fieldset>
  );
}

interface NameBoxProps extends Omit<NameSwitchesProps, "words"> {
  readonly name: NamedWords;
  /** Whether the focus goes into the box, because a key opened it. */
  readonly withKeys: boolean;
  readonly onClose: () => void;
}

/** The switches for the words that the author clicked, beside them. */
export function NameBox({ name, withKeys, onClose, ...switches }: NameBoxProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (withKeys) box.current?.querySelector("button")?.focus();
  }, [withKeys, name.from]);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- its buttons take the key
    <div
      ref={box}
      className={styles.box}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onClose();
      }}
    >
      <NameSwitches words={name.words} {...switches} />
    </div>
  );
}

interface SuggestionsProps {
  readonly id: string;
  readonly options: readonly Suggestion[];
  readonly at: number | null;
  readonly tags: readonly NamedTag[];
  readonly onAccept: (option: Suggestion) => void;
}

/** The names that the typed letters begin. The focus stays in the text, which has the keys. */
export function Suggestions({ id, options, at, tags, onAccept }: SuggestionsProps) {
  return (
    <div role="listbox" id={id} aria-label="Suggested tags" className={styles.box}>
      {options.map((option, i) => {
        const tag = tags.find((each) => each.id === option.tag);
        const isOther = tag && tag.name !== option.name;
        return (
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the text has the keys
          <div
            key={`${option.tag} ${option.name}`}
            id={`${id}-${i}`}
            role="option"
            tabIndex={-1}
            aria-selected={i === at}
            // Otherwise a click would take the focus from the text.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onAccept(option)}
          >
            {option.name}
            <small>, {[isOther && tag.name, tag?.type].filter(Boolean).join(", ")}</small>
          </div>
        );
      })}
    </div>
  );
}
