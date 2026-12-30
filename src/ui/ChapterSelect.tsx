import type { Story } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";

interface ChapterSelectProps {
  readonly story: Story;
  /** The chapter that a scene is in, or null for one that is unplaced. */
  readonly value: string | null;
  readonly onChange: (chapter: string | null) => void;
  /** For a place without a visible label. */
  readonly label?: string;
}

/** Puts a scene in a chapter, or in none. */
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
    </select>
  );
}
