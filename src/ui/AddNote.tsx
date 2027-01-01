import { useId, useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import type { NoteTarget } from "../model/ideas.ts";
import { toPlainText } from "../model/richText.ts";
import { Dialog } from "./Dialog.tsx";
import { addNoteTo } from "./ideaActions.ts";
import type { IdeaWindowProps } from "./ideaWindow.ts";

interface AddNoteProps extends Omit<IdeaWindowProps, "link"> {
  readonly link: NoteTarget;
}

/** Writes down a note on a scene, a chapter or a tag, without leaving the view. It is an idea. */
export function AddNote({ story, change, link, name, onSaid, onClose }: AddNoteProps) {
  const form = useId();
  const [words, setWords] = useState("");
  return (
    <Dialog
      title={`Note on “${name}”`}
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
        onSubmit={(event) => {
          event.preventDefault();
          // A note without words is none.
          if (toPlainText(words).trim() !== "") {
            if (!addNoteTo(story, change, words, link)) return;
            onSaid(`Note added to “${name}”. It is in Ideas too, without a place on the board.`);
          }
          onClose();
        }}
      >
        <RichTextEditor
          label="Note"
          size="note"
          hasPickers={false}
          isFirst
          placeholder="Jot something down..."
          value={words}
          onChange={setWords}
        />
      </form>
    </Dialog>
  );
}
