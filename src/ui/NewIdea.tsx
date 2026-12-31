import { useId } from "react";
import { addIdeaFor } from "../model/ideas.ts";
import type { Belonging, Story } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { Dialog } from "./Dialog.tsx";
import styles from "./IdeaForm.module.css";

interface NewIdeaProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  /** The scene or chapter that it is linked to. */
  readonly link: Belonging;
  /** The title of that. */
  readonly name: string;
  readonly onSaid: (words: string) => void;
  readonly onClose: () => void;
}

/** Writes down an idea that belongs to a scene or a chapter, without leaving the view. */
export function NewIdea({ story, change, link, name, onSaid, onClose }: NewIdeaProps) {
  const form = useId();
  return (
    <Dialog
      title={`New idea for “${name}”`}
      holdsWork
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Save
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          const words = new FormData(event.currentTarget);
          const said = (field: string) => {
            const value = words.get(field);
            return typeof value === "string" ? value.trim() : "";
          };
          const title = said("title");
          const edit = attempt(story, change, (now) => addIdeaFor(now, title, said("notes"), link));
          if (!edit.ok) return;
          onSaid(`Idea “${title}” added to Ideas and linked to “${name}”.`);
          onClose();
        }}
      >
        <label>
          Title
          <input
            data-focus-first
            type="text"
            name="title"
            autoComplete="off"
            required
            // Spaces alone are no title.
            pattern=".*\S.*"
            title="At least one letter or sign"
          />
        </label>
        <label>
          Notes (optional)
          <textarea name="notes" rows={5} />
        </label>
      </form>
    </Dialog>
  );
}
