import type { Story } from "../model/story.ts";
import { chapterPlace, chapterTitle } from "../model/titles.ts";

interface ChapterSelectProps {
  readonly story: Story;
  /** The chapter that a scene is in, or null for the shared unplaced one. */
  readonly value: string | null;
  readonly onChange: (chapter: string | null) => void;
  /** For a place without a visible label. */
  readonly label?: string;
}

/** Puts a scene in a chapter, placed or not, or in the shared unplaced one. */
export function ChapterSelect({ story, value, onChange, label }: ChapterSelectProps) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={({ target }) => onChange(target.value === "" ? null : target.value)}
    >
      <option value="">Unplaced</option>
      {story.chapters.map((chapter, i) => (
        <option key={chapter.id} value={chapter.id}>
          {i + 1}. {chapterTitle(chapter, story)}
        </option>
      ))}
      {story.unplacedChapters.map((chapter) => (
        <option key={chapter.id} value={chapter.id}>
          {chapterPlace(story, chapter.id)}
        </option>
      ))}
    </select>
  );
}
