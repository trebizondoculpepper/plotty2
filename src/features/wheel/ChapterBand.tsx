// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useState, type KeyboardEvent } from "react";
import type { ChapterPart } from "../../model/wheelPlaces.ts";
import type { Color, Story } from "../../model/story.ts";
import { chapterOnPage } from "../../ui/chapterOnPage.ts";
import type { Measure } from "../../ui/measure.ts";
import { ownPaint } from "../../ui/paint.ts";
import { count, inspectorHint } from "../../ui/words.ts";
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
  readonly onOpenChapter: (chapter: string) => void;
  readonly onMenu: (chapter: string, x: number, y: number) => void;
}

/**
 * Round the ring, each chapter as wide as its scenes. One without scenes has a place for some. Tab
 * reaches one of them, and the arrow keys the others.
 */
export function ChapterBand(props: ChapterBandProps) {
  const { story, chapters, measure, onOpenChapter, onMenu } = props;
  const [reached, setReached] = useState<string | null>(null);
  const shown = chapters.filter(({ isShown }) => isShown).map(({ chapter }) => chapter);
  const stop = shown.find((id) => id === reached) ?? shown.at(0);

  function openMenu(id: string, { currentTarget }: { readonly currentTarget: Element }) {
    // The box of a bent band can have its middle elsewhere, and its words are on it.
    const words = currentTarget.querySelector("text") ?? currentTarget;
    const { left, bottom } = words.getBoundingClientRect();
    onMenu(id, left, bottom);
  }

  function onKeyDown(id: string, event: KeyboardEvent) {
    const { key } = event;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      openMenu(id, event);
      return;
    }
    const now = shown.indexOf(id);
    const next = {
      ArrowLeft: now - 1,
      ArrowUp: now - 1,
      ArrowRight: now + 1,
      ArrowDown: now + 1,
      Home: 0,
      End: shown.length - 1,
    }[key];
    if (next === undefined) return;
    event.preventDefault();
    chapterOnPage(shown[(next + shown.length) % shown.length])?.focus();
  }

  return (
    <>
      {chapters.map(
        ({ chapter, isEmpty, arc }) =>
          isEmpty && (
            <path key={chapter} d={wedgePath(RING, arc)} className={styles.emptyChapter} />
          ),
      )}
      <g role="toolbar" aria-label={divisionOf(story).Many}>
        {chapters.map(({ chapter, title, color, arc, scenes, isShown }) =>
          isShown ? (
            <g
              key={chapter}
              {...ownPaint(color)}
              role="button"
              aria-haspopup="menu"
              aria-label={`${title}, ${count(scenes, "scene")}`}
              tabIndex={chapter === stop ? 0 : -1}
              data-band={chapter}
              data-chapter-menu={chapter}
              className={styles.chapter}
              onFocus={() => setReached(chapter)}
              onKeyDown={(event) => onKeyDown(chapter, event)}
              onClick={(event) => {
                // Only what presses it without a pointer, such as a screen reader.
                if (event.detail === 0) openMenu(chapter, event);
              }}
              onDoubleClick={() => onOpenChapter(chapter)}
            >
              <title>{inspectorHint(title, story)}</title>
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
