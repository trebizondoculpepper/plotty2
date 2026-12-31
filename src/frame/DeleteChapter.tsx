import { useState } from "react";
import { chapterContents } from "../model/chapters.ts";
import { sameName } from "../model/names.ts";
import type { Chapter, Story } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { count, listed } from "../ui/words.ts";
import styles from "./ChapterBar.module.css";
import { divisionOf } from "../model/storyKind.ts";

interface DeleteChapterProps {
  readonly story: Story;
  readonly chapter: Chapter;
  /** Says what came of it, or gives null when it failed. */
  readonly onSave: () => string | null;
  readonly onDelete: () => void;
  readonly onClose: () => void;
}

/** Says what goes with a chapter, and asks for its name when it has scenes. */
export function DeleteChapter({ story, chapter, onSave, onDelete, onClose }: DeleteChapterProps) {
  const [typed, setTyped] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const division = divisionOf(story);
  const title = chapterTitle(chapter, story);
  const { scenes, words, notes, passageNotes, sharedTags } = chapterContents(story, chapter);
  const losses = [
    count(scenes, "scene"),
    ...(words > 0 ? [`${count(words, "word")} of text`] : []),
    ...(notes > 0 ? [`${count(notes, "note")} from the Jotter`] : []),
  ];
  const isSure = scenes === 0 || sameName(typed, title);
  return (
    <Dialog
      title={`Delete “${title}”?`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" data-focus-first onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.danger} disabled={!isSure} onClick={onDelete}>
            Delete {division.one}
          </button>
        </>
      }
    >
      {scenes === 0 ? (
        <p>This {division.one} has no scenes.</p>
      ) : (
        <p>This will permanently remove {listed(losses)}.</p>
      )}
      {passageNotes > 0 && (
        <p>
          {passageNotes === 1 ? "A note" : `${passageNotes} notes`} on its passages will stay in
          Ideas.
        </p>
      )}
      {sharedTags.length > 0 && (
        <p>
          Tags that are also in other {division.many}: {sharedTags.join(", ")}. Their threads may
          break.
        </p>
      )}
      <p>
        Undo brings the {division.one} back. Once this page is closed or reloaded, it can only do
        that if autosave is on.
      </p>
      {scenes > 0 && (
        <>
          <button type="button" onClick={() => setSaved(onSave())}>
            Download a copy of the story first
          </button>
          <output>{saved !== null && <p>{saved}</p>}</output>
          <label className={styles.confirm}>
            Type the {division.one} name to confirm
            <input
              type="text"
              autoComplete="off"
              value={typed}
              onChange={({ target }) => setTyped(target.value)}
            />
          </label>
        </>
      )}
    </Dialog>
  );
}
