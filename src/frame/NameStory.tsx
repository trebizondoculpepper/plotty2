import { useId, useState } from "react";
import { Dialog } from "../ui/Dialog.tsx";
import styles from "./NameStory.module.css";

interface NameStoryProps {
  readonly title?: string;
  /** The name that it has. */
  readonly initial?: string;
  /** The words on the button. */
  readonly action?: string;
  /** Takes a name that has more than spaces in it. */
  readonly onName: (name: string) => void;
  readonly onClose: () => void;
}

/** Asks for a name, such as before a story without one is saved. */
export function NameStory(props: NameStoryProps) {
  const { title = "Name your story", initial = "", action = "Save story", onName, onClose } = props;
  const id = useId();
  /** How often it was tried without a name. */
  const [tries, setTries] = useState(0);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      holdsWork
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={id}>
            {action}
          </button>
        </>
      }
    >
      <form
        id={id}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const typed = new FormData(event.currentTarget).get("title");
          const name = typeof typed === "string" ? typed.trim() : "";
          if (name !== "") return onName(name);
          setTries(tries + 1);
          event.currentTarget.querySelector("input")?.focus();
        }}
      >
        <label htmlFor={`${id}-name`}>Name of the story</label>
        <input
          id={`${id}-name`}
          type="text"
          name="title"
          data-focus-first
          defaultValue={initial}
          // Typing puts another one in its place.
          onFocus={({ target }) => target.select()}
          autoComplete="off"
          aria-required="true"
          aria-invalid={tries > 0}
          aria-describedby={tries > 0 ? `${id}-problem ${id}-why` : `${id}-why`}
        />
        <p id={`${id}-why`}>You find it by this name in My Stories, and can change it later.</p>
        <div role="alert" id={`${id}-problem`}>
          {tries > 0 && <p key={tries}>Type a name first, with at least one letter or sign.</p>}
        </div>
      </form>
    </Dialog>
  );
}
