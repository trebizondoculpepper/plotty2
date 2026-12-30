import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import type { Chapter, Color, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle } from "../model/titles.ts";
import { choose, NOTHING, type Selection } from "../state/selection.ts";
import { colorWords } from "../theme/palettes.ts";
import { ownPaint } from "../ui/paint.ts";
import styles from "./ChapterBar.module.css";
import { ALL } from "./chapterStops.ts";

interface ChapterListProps {
  readonly story: Story;
  /** The chapters that the views show. With none, they show all. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  /** The colour of the chapters that don't fade, or null while none does. */
  readonly filterColor: Color | null;
  /** The checkbox that Tab reaches: a chapter, or all of them. */
  readonly at: string;
  readonly onAt: (at: string) => void;
}

/** A checkbox for each chapter, and one for all. */
export function ChapterList(props: ChapterListProps) {
  const { story, choice, onChoose, filterColor, at, onAt } = props;
  const { chapters } = story;
  const { chosen } = choice;
  const list = useRef<HTMLDivElement>(null);
  /** What takes the focus next. At first it is where the list opens. */
  const focusOn = useRef<string | null>(at);
  const order = chapters.map(({ id }) => id);
  const stops = [ALL, ...order];
  const reached = stops.includes(at) ? at : ALL;

  function focusStop(id: string) {
    list.current?.querySelector<HTMLElement>(`[data-stop="${CSS.escape(id)}"]`)?.focus();
  }
  useLayoutEffect(() => {
    if (focusOn.current !== null) focusStop(focusOn.current);
    focusOn.current = null;
  });

  function pick(id: string, range: boolean) {
    onAt(id);
    onChoose(id === ALL ? NOTHING : choose(choice, id, order, { toggle: true, range }));
  }

  function onKeyDown(event: KeyboardEvent) {
    const { target, key, metaKey, ctrlKey, altKey, shiftKey } = event;
    const id = target instanceof HTMLElement ? target.dataset.stop : undefined;
    if (id === undefined || altKey) return;
    if (key === "Enter") {
      event.preventDefault();
      pick(id, shiftKey);
      return;
    }
    const now = stops.indexOf(id);
    const next = { ArrowUp: now - 1, ArrowDown: now + 1, Home: 0, End: stops.length - 1 }[key];
    if (next === undefined || metaKey || ctrlKey || shiftKey) return;
    event.preventDefault();
    const to = stops[(next + stops.length) % stops.length];
    onAt(to);
    focusStop(to);
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the checkboxes take the keys
    <div ref={list} className={styles.list} onKeyDown={onKeyDown}>
      <label className={styles.row}>
        <input
          type="checkbox"
          data-stop={ALL}
          checked={chosen.length === 0}
          tabIndex={reached === ALL ? 0 : -1}
          onChange={() => pick(ALL, false)}
        />
        <span>All {divisionOf(story).many}</span>
      </label>
      {chapters.map((chapter) => (
        <Row
          key={chapter.id}
          title={chapterTitle(chapter, story)}
          chapter={chapter}
          isChosen={chosen.includes(chapter.id)}
          isFaded={filterColor !== null && chapter.color !== filterColor}
          isReached={reached === chapter.id}
          onPick={(range) => pick(chapter.id, range)}
        />
      ))}
    </div>
  );
}

interface RowProps {
  readonly chapter: Chapter;
  readonly title: string;
  readonly isChosen: boolean;
  readonly isFaded: boolean;
  readonly isReached: boolean;
  readonly onPick: (range: boolean) => void;
}

function Row(props: RowProps) {
  const { chapter, title, isChosen, isFaded, isReached, onPick } = props;
  return (
    // The checkbox has the keys, and this only adds Shift to a click on its words.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <label
      {...ownPaint(chapter.color)}
      data-chapter={chapter.id}
      data-dimmed={isFaded}
      className={styles.row}
      onClick={(event) => {
        // Some browsers leave the checkbox alone when its words are clicked with Shift.
        if (!event.shiftKey || event.target instanceof HTMLInputElement) return;
        event.preventDefault();
        onPick(true);
      }}
    >
      <input
        type="checkbox"
        data-stop={chapter.id}
        checked={isChosen}
        title={colorWords(chapter.color) || undefined}
        tabIndex={isReached ? 0 : -1}
        onChange={({ nativeEvent }) =>
          onPick(nativeEvent instanceof MouseEvent && nativeEvent.shiftKey)
        }
      />
      <span>{title}</span>
    </label>
  );
}
