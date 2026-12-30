// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import type { ChapterPart } from "../../model/wheelPlaces.ts";
import type { Color, Story } from "../../model/story.ts";
import type { Measure } from "../../ui/measure.ts";
import { ownPaint } from "../../ui/paint.ts";
import { count } from "../../ui/words.ts";
import { CurvedLabel } from "./CurvedLabel.tsx";
import { CHAPTERS, RING, wedgePath, type Arc } from "./geometry.ts";
import { chapterLabel } from "./labels.ts";
import styles from "./Wheel.module.css";
import { divisionOf } from "../../model/storyKind.ts";

export interface DrawnChapter extends Pick<ChapterPart, "chapter" | "isEmpty"> {
  readonly title: string;
  readonly color: Color | null;
  readonly scenes: number;
  readonly arc: Arc;
  readonly isShown: boolean;
}

interface ChapterBandProps {
  readonly story: Story;
  readonly chapters: readonly DrawnChapter[];
  readonly measure: Measure;
  /** For a double click. Whoever can't do that has the same in the bar above. */
  readonly onSettings: (chapter: string) => void;
}

/** Round the ring, each chapter as wide as its scenes. One without scenes has a place for some. */
export function ChapterBand({ story, chapters, measure, onSettings }: ChapterBandProps) {
  const shown = chapters.filter(({ isShown }) => isShown);
  const said = shown.map(({ title, scenes }) => `${title}, ${count(scenes, "scene")}`);
  return (
    <>
      {chapters.map(
        ({ chapter, isEmpty, arc }) =>
          isEmpty && (
            <path key={chapter} d={wedgePath(RING, arc)} className={styles.emptyChapter} />
          ),
      )}
      <g role="img" aria-label={`${divisionOf(story).Many}: ${said.join("; ")}.`}>
        {chapters.map(({ chapter, title, color, arc, isShown }) =>
          isShown ? (
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the bar above has the same
            <g
              key={chapter}
              {...ownPaint(color)}
              data-band={chapter}
              className={styles.chapter}
              onDoubleClick={() => onSettings(chapter)}
            >
              <title>{title}</title>
              <path d={wedgePath(CHAPTERS, arc)} />
              <CurvedLabel label={chapterLabel(title, arc, measure)} arc={arc} band={CHAPTERS} />
            </g>
          ) : (
            <path key={chapter} d={wedgePath(CHAPTERS, arc)} className={styles.elsewhere} />
          ),
        )}
      </g>
    </>
  );
}
