import { useId, useState } from "react";
import { isIn } from "../model/words.ts";
import { Dialog } from "./Dialog.tsx";
import styles from "./ChooseLink.module.css";

interface LinkChoice {
  readonly id: string;
  readonly name: string;
  /** Where to look for words. Left out where that is the name. */
  readonly text?: string;
  readonly isLinked: boolean;
}

interface ChooseLinkProps {
  readonly title: string;
  /** What is chosen, such as "Idea". */
  readonly what: string;
  /** The label of the field that finds one. */
  readonly find: string;
  readonly choices: readonly LinkChoice[];
  /** Says how many there are, or that there are none at all. */
  readonly counted: (number: number) => string;
  /** Says that the words fit none of them. */
  readonly none: string;
  readonly onLink: (choice: LinkChoice) => void;
  readonly onClose: () => void;
}

/** Asks for one of many things to link to. Those that are linked already show, and are off. */
export function ChooseLink(props: ChooseLinkProps) {
  const { title, what, find, choices, counted, none, onLink, onClose } = props;
  const form = useId();
  const [words, setWords] = useState("");
  const [wanted, setWanted] = useState<string | null>(null);
  const found = choices.filter(({ name, text = name }) => isIn(text, words));
  // One that the words leave out isn't linked unseen.
  const chosen = found.find(({ id }) => id === wanted);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Link
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen) onLink(chosen);
        }}
      >
        <label className={styles.find}>
          {find}
          <input
            data-focus-first
            type="text"
            autoComplete="off"
            value={words}
            onChange={({ target }) => setWords(target.value)}
          />
        </label>
        <output>{found.length === 0 && choices.length > 0 ? none : counted(found.length)}</output>
        {found.length > 0 && (
          <fieldset aria-label={what} className={styles.choices}>
            {found.map(({ id, name, isLinked }) => (
              <label key={id}>
                <input
                  type="radio"
                  name="choice"
                  required
                  disabled={isLinked}
                  checked={id === chosen?.id}
                  onChange={() => setWanted(id)}
                />
                <span>
                  {name}
                  {isLinked && <small> · Linked already</small>}
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </form>
    </Dialog>
  );
}
