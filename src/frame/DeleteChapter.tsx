import { useId } from "react";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterWhere } from "../model/chapters.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { count, listed } from "../ui/words.ts";
import styles from "./ChapterBar.module.css";

interface DeleteChapterProps {
  readonly story: Story;
  /** One or more. */
  readonly chapters: readonly Chapter[];
  readonly onDelete: () => void;
  readonly onClose: () => void;
}

/** Asks before chapters go, and says what stays. */
export function DeleteChapter({ story, chapters, onDelete, onClose }: DeleteChapterProps) {
  const text = useId();
  const { one, many } = divisionOf(story);
  const isOne = chapters.length === 1;
  const isGoing = (id: string | null) => chapters.some((chapter) => chapter.id === id);
  const scenes = story.scenes.filter(({ chapter }) => isGoing(chapter)).length;
  const its = isOne ? "its" : "their";
  const Its = isOne ? "Its" : "Their";
  const stay =
    scenes === 0
      ? isOne
        ? `This ${one} has no scenes.`
        : `These ${many} have no scenes.`
      : scenes === 1
        ? `${Its} only scene stays, with everything in it, and goes to the end of “Unplaced”.`
        : `${Its} ${scenes} scenes stay, with everything in them, and go to the end of “Unplaced”.`;
  const goes = [
    isOne ? "its title" : "their titles",
    isOne ? "its colour" : "their colours",
    ...(story.pictures.some(({ of }) => isGoing(of)) ? [`${its} pictures`] : []),
  ];
  const what = isOne ? one : count(chapters.length, one);
  return (
    <Dialog
      title={`Delete ${isOne ? nameOf(story, chapters[0]) : what}?`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" data-focus-first aria-describedby={text} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.danger} onClick={onDelete}>
            Delete {what}
          </button>
        </>
      }
    >
      <div id={text}>
        {!isOne && <p>{listed(chapters.map((chapter) => nameOf(story, chapter)))}.</p>}
        <p>{stay}</p>
        <p>This removes {listed(goes)}.</p>
        <p>
          Undo brings the {isOne ? one : many} back. Once this page is closed or reloaded, it can
          only do that if autosave is on.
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
