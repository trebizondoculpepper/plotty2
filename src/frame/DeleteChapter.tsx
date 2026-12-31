import { useId } from "react";
import { countWords } from "../model/richText.ts";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterWhere } from "../model/chapters.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { listed } from "../ui/words.ts";
import styles from "./ChapterBar.module.css";

interface DeleteChapterProps {
  readonly story: Story;
  readonly chapter: Chapter;
  readonly onDelete: () => void;
  readonly onClose: () => void;
}

/** Asks before a chapter goes, and says what stays. */
export function DeleteChapter({ story, chapter, onDelete, onClose }: DeleteChapterProps) {
  const text = useId();
  const { one } = divisionOf(story);
  const scenes = story.scenes.filter((scene) => scene.chapter === chapter.id).length;
  const stay =
    scenes === 0
      ? `This ${one} has no scenes.`
      : scenes === 1
        ? "Its only scene stays, with everything in it, and goes to the end of “Unplaced”."
        : `Its ${scenes} scenes stay, with everything in them, and go to the end of “Unplaced”.`;
  const goes = [
    "its title",
    "its colour",
    ...(countWords(chapter.notes) > 0 ? ["its notes in the Jotter"] : []),
    ...(story.pictures.some(({ of }) => of === chapter.id) ? ["its pictures"] : []),
  ];
  return (
    <Dialog
      title={`Delete ${nameOf(story, chapter)}?`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" data-focus-first aria-describedby={text} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.danger} onClick={onDelete}>
            Delete {one}
          </button>
        </>
      }
    >
      <div id={text}>
        <p>{stay}</p>
        <p>This removes {listed(goes)}.</p>
        <p>
          Undo brings the {one} back. Once this page is closed or reloaded, it can only do that if
          autosave is on.
        </p>
      </div>
    </Dialog>
  );
}

/** Its title, or where it is when it has none. */
function nameOf(story: Story, chapter: Chapter): string {
  if (chapter.title.trim() !== "") return `“${chapter.title}”`;
  const where = chapterWhere(story, chapter.id);
  return `the untitled ${where.charAt(0).toLowerCase()}${where.slice(1)}`;
}
