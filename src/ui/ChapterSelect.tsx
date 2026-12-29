import type { Chapter } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";

interface ChapterSelectProps {
  readonly chapters: readonly Chapter[];
  /** The chapter that a scene is in, or null for one that is unplaced. */
  readonly value: string | null;
  readonly onChange: (chapter: string | null) => void;
  /** For a place without a visible label. */
  readonly label?: string;
}

/** Puts a scene in a chapter, or in none. */
export function ChapterSelect({ chapters, value, onChange, label }: ChapterSelectProps) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={({ target }) => onChange(target.value === "" ? null : target.value)}
    >
      <option value="">Unplaced</option>
      {chapters.map((chapter, i) => (
        <option key={chapter.id} value={chapter.id}>
          {i + 1}. {chapterTitle(chapter)}
        </option>
      ))}
    </select>
  );
}
