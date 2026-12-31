// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useContext, useState, type KeyboardEvent, type ReactNode, type SVGProps } from "react";
import type { ChapterPart } from "../../model/wheelPlaces.ts";
import type { Color, Story } from "../../model/story.ts";
import { chapterOnPage } from "../../ui/chapterOnPage.ts";
import { useMovableChapter } from "../../ui/useMovableScene.ts";
import type { Measure } from "../../ui/measure.ts";
import { ownPaint } from "../../ui/paint.ts";
import { count, inspectorHint } from "../../ui/words.ts";
import { IdeaLightsContext, withIdeas } from "../../ui/ideaLights.ts";
import { besideBulb, bulbOnBand, type BulbPlace } from "./stampPlaces.ts";
import { WheelBulb } from "./WheelBulb.tsx";
import { CurvedLabel } from "./CurvedLabel.tsx";
import { wedgePath, type Arc, type Band } from "./geometry.ts";
import { chapterLabel } from "./labels.ts";
import styles from "./Wheel.module.css";

export interface DrawnChapter extends Pick<ChapterPart, "chapter" | "isEmpty"> {
  readonly title: string;
  readonly color: Color | null;
  readonly scenes: number;
  readonly arc: Arc;
  /** The other parts of its band, where its scenes don't all stand side by side. */
  readonly otherArcs?: readonly Arc[];
  readonly isShown: boolean;
}

interface ChapterBandProps {
  readonly story: Story;
  /** What a screen reader calls all of them. */
  readonly name: string;
  readonly chapters: readonly DrawnChapter[];
  /** What comes before the title of each in its name. */
  readonly prefix?: string;
  readonly band: Band;
  /** Where the scenes are that belong to them. */
  readonly scenesBand: Band;
  readonly measure: Measure;
  readonly onOpenChapter: (chapter: string) => void;
  readonly onMenu: (chapter: string, x: number, y: number) => void;
  /** Moves it by one place among all chapters. */
  readonly onStep: (chapter: string, by: 1 | -1) => void;
}

/** One chapter, which can be dragged to another place. A finger uses its menu for that. */
function MovableChapter({
  chapter,
  ...props
}: SVGProps<SVGGElement> & {
  readonly chapter: string;
  readonly children: ReactNode;
}) {
  const { moveProps, isMoving } = useMovableChapter(chapter);
  return <g {...props} {...moveProps} data-moving={isMoving} />;
}

/**
 * Round the ring or on the outer track, each chapter as wide as its scenes. One without scenes has a place for some. Tab
 * reaches one of them, and the arrow keys the others.
 */
export function ChapterBand(props: ChapterBandProps) {
  const { story, name, chapters, prefix = "", band, scenesBand } = props;
  const { measure, onOpenChapter, onMenu, onStep } = props;
  const { counts } = useContext(IdeaLightsContext);
  const [reached, setReached] = useState<string | null>(null);
  const linksOf = (id: string) => counts.get(id) ?? 0;
  const bulbOf = (id: string, arc: Arc) => (linksOf(id) > 0 ? bulbOnBand(band, arc) : null);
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
    if (event.altKey || event.shiftKey) return;
    if (event.metaKey || event.ctrlKey) {
      // As on the heading of a column in Overview.
      const by = { ArrowLeft: -1, ArrowRight: 1 }[key];
      if (by !== 1 && by !== -1) return;
      event.preventDefault();
      onStep(id, by);
      return;
    }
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
            <path key={chapter} d={wedgePath(scenesBand, arc)} className={styles.emptyChapter} />
          ),
      )}
      <g role="toolbar" aria-label={name}>
        {chapters.map(({ chapter, title, color, arc, otherArcs = [], scenes, isShown }) =>
          isShown ? (
            <MovableChapter
              key={chapter}
              chapter={chapter}
              {...ownPaint(color)}
              role="button"
              aria-haspopup="menu"
              aria-label={withIdeas(
                `${prefix}${title}, ${count(scenes, "scene")}`,
                linksOf(chapter),
              )}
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
              {[arc, ...otherArcs].map((part) => (
                <BandPart
                  key={part.start}
                  title={title}
                  arc={part}
                  band={band}
                  measure={measure}
                  bulb={part === arc ? bulbOf(chapter, arc) : null}
                />
              ))}
              <WheelBulb link={{ kind: "chapter", id: chapter }} place={bulbOf(chapter, arc)} />
            </MovableChapter>
          ) : (
            <path key={chapter} d={wedgePath(band, arc)} className={styles.elsewhere} />
          ),
        )}
      </g>
    </>
  );
}

interface BandPartProps extends Pick<ChapterBandProps, "band" | "measure"> {
  readonly title: string;
  readonly arc: Arc;
  /** What the title leaves room for. */
  readonly bulb?: BulbPlace | null;
}

/** A part of the band with the title in it. */
export function BandPart({ title, arc, band, measure, bulb = null }: BandPartProps) {
  const room = bulb ? besideBulb(arc, bulb) : arc;
  return (
    <>
      <path d={wedgePath(band, arc)} />
      <CurvedLabel label={chapterLabel(title, room, measure, band)} arc={room} band={band} />
    </>
  );
}
