import { useId, useState } from "react";
import { addTag } from "../../model/tags.ts";
import { attempt } from "../../state/attempt.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagChoiceList.module.css";

interface NewTagProps extends Pick<ViewProps, "story" | "change"> {
  readonly onAdded: () => void;
}

/** The button that adds a tag, and the window that asks for its name. */
export function NewTag({ story, change, onAdded }: NewTagProps) {
  const [isOpen, setIsOpen] = useState(false);
  const form = useId();
  const close = () => setIsOpen(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        + New tag
      </button>
      {isOpen && (
        <Dialog
          title="New tag"
          onClose={close}
          buttons={
            <>
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button type="submit" form={form}>
                Add
              </button>
            </>
          }
        >
          <form
            id={form}
            onSubmit={(event) => {
              event.preventDefault();
              const name = new FormData(event.currentTarget).get("name");
              const edit = attempt(story, change, (now) =>
                addTag(now, typeof name === "string" ? name : ""),
              );
              if (!edit.ok) return;
              close();
              onAdded();
            }}
          >
            <label className={styles.field}>
              Name of the new tag
              <input type="text" name="name" autoComplete="off" required />
            </label>
          </form>
        </Dialog>
      )}
    </>
  );
}
