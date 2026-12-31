import { useId, useState } from "react";
import type { ChapterEnd, ChapterOnTrack, ChapterSpot } from "../model/chapters.ts";
import { partOf } from "../model/placement.ts";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle } from "../model/titles.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { TrackAngle } from "../ui/TrackAngle.tsx";
import styles from "../ui/MoveScenes.module.css";

interface MoveChapterProps {
  readonly story: Story;
  readonly chapter: Chapter;
  readonly onMove: (spot: ChapterSpot | ChapterEnd | ChapterOnTrack) => void;
  readonly onClose: () => void;
}

const START = "";

/**
 * Asks where a chapter should go, in the book or outside it. It does with two lists, and
 * an angle for the outer track, what dragging does.
 */
export function MoveChapter({ story, chapter, onMove, onClose }: MoveChapterProps) {
  const form = useId();
  const division = divisionOf(story);
  const now = partOf(story, chapter.id) ?? "chapters";
  const [part, setPart] = useState(now);
  const othersIn = (where: typeof part) => story[where].filter(({ id }) => id !== chapter.id);
  const others = othersIn(part);
  // It begins with where the chapter is.
  const [after, setAfter] = useState(
    () => story[now][story[now].findIndex(({ id }) => id === chapter.id) - 1]?.id ?? START,
  );

  const [angle, setAngle] = useState("");
  // Without a scene there is nothing that could stand there.
  const hasAngle =
    part === "unplacedChapters" && story.scenes.some((scene) => scene.chapter === chapter.id);

  function spot(): ChapterSpot | ChapterEnd | ChapterOnTrack {
    const first = others.length > 0 ? { before: others[0].id } : null;
    const beside = after === START ? first : { after };
    if (hasAngle && angle !== "") return { at: Number(angle), beside };
    return beside ?? { endOf: part };
  }

  return (
    <Dialog
      title={`Move “${chapterTitle(chapter, story)}”`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Move
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          onMove(spot());
        }}
      >
        <label>
          Where
          <select
            value={part}
            onChange={({ target }) => {
              const next = target.value === "chapters" ? "chapters" : "unplacedChapters";
              setPart(next);
              setAfter(othersIn(next).at(-1)?.id ?? START);
            }}
          >
            <option value="chapters">In the book</option>
            <option value="unplacedChapters">Unplaced</option>
          </select>
        </label>
        <label>
          Position
          <select value={after} onChange={({ target }) => setAfter(target.value)}>
            <option value={START}>{others.length === 0 ? "The only one" : "At the start"}</option>
            {others.map((other, i) => (
              <option key={other.id} value={other.id}>
                {i === others.length - 1 ? "At the end, after" : "After"} {i + 1}.{" "}
                {chapterTitle(other, story)}
              </option>
            ))}
          </select>
        </label>
        {hasAngle && (
          <TrackAngle
            value={angle}
            placeholder={
              now === part ? "Leave blank to stay there" : "Leave blank for the next free place"
            }
            onChange={setAngle}
          />
        )}
        {now === "chapters" && part !== now && othersIn(now).length === 0 && (
          <p>An empty {division.one} takes its place in the book.</p>
        )}
      </form>
    </Dialog>
  );
}
