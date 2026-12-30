import { useId, useState } from "react";
import { TextColoringContext } from "../editor/coloring.ts";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { chapterHeading } from "../model/chapters.ts";
import { recolor } from "../model/recolor.ts";
import { editChapter, type Chapter, type Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { attempt } from "../state/attempt.ts";
import { LABELS } from "../theme/palettes.ts";
import { Drawer } from "../ui/Drawer.tsx";
import { Palette } from "../ui/Palette.tsx";
import styles from "./ChapterInspector.module.css";

interface ChapterInspectorProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly chapter: Chapter;
  readonly onClose: () => void;
}

/** The title, the notes and the colour of a chapter. Nothing changes until they are saved. */
export function ChapterInspector({ story, change, chapter, onClose }: ChapterInspectorProps) {
  const form = useId();
  const [title, setTitle] = useState(chapter.title);
  const [notes, setNotes] = useState(chapter.notes);
  const [color, setColor] = useState(chapter.color);
  const isChanged = title !== chapter.title || notes !== chapter.notes || color !== chapter.color;

  function save() {
    if (isChanged) {
      attempt(story, change, (now) => {
        const edit = editChapter(now, chapter.id, { title: title.trim(), notes });
        return edit.ok ? recolor(edit.story, "chapters", [chapter.id], color) : edit;
      });
    }
    onClose();
  }

  return (
    <Drawer
      label={`${divisionOf(story).One} Inspector`}
      title={chapterHeading(story, chapter)}
      onClose={onClose}
      holdsWork={isChanged}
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
      <div className={styles.fields}>
        <form
          id={form}
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label>
            Title
            <input
              data-focus-first
              type="text"
              autoComplete="off"
              value={title}
              onChange={({ target }) => setTitle(target.value)}
            />
          </label>
        </form>
        <section aria-label="Notes">
          <h3>Notes</h3>
          {/* Colours for words has its own window, which this one would cover. */}
          <TextColoringContext value={null}>
            <RichTextEditor
              label={`Notes on this ${divisionOf(story).one}`}
              size="note"
              placeholder="Jot something down..."
              value={notes}
              onChange={setNotes}
            />
          </TextColoringContext>
        </section>
        <section aria-label="Colour">
          <h3>Colour</h3>
          <Palette
            none="No colour"
            table={LABELS}
            label="Labels"
            color={color}
            isOff={false}
            onPick={setColor}
          />
        </section>
      </div>
    </Drawer>
  );
}
