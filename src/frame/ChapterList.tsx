import { DragDropProvider, useDraggable } from "@dnd-kit/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import type { ChapterSpot } from "../model/chapters.ts";
import type { Chapter, Color, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle } from "../model/titles.ts";
import { choose, NOTHING, type Selection } from "../state/selection.ts";
import { colorWords } from "../theme/palettes.ts";
import { ChapterField } from "../ui/ChapterField.tsx";
import { BY_ITSELF, PLUGINS, pointerIn } from "../ui/dragging.ts";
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
  readonly onRename: (id: string, title: string) => void;
  readonly onMove: (id: string, to: ChapterSpot) => void;
  readonly onDragging: (isDragging: boolean) => void;
}

/** A checkbox for each chapter, and one for all. */
export function ChapterList(props: ChapterListProps) {
  const { story, choice, onChoose, filterColor, at, onAt, onRename, onMove, onDragging } = props;
  const { chapters } = story;
  const { chosen } = choice;
  const list = useRef<HTMLDivElement>(null);
  /** What takes the focus next. At first it is where the list opens. */
  const focusOn = useRef<string | null>(at);
  const [editing, setEditing] = useState<string | null>(null);
  const [spot, setSpot] = useState<ChapterSpot | null>(null);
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
    // It ends the renaming, and would close the list too.
    if (key === "Escape" && editing !== null) event.stopPropagation();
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
      <DragDropProvider
        sensors={BY_ITSELF}
        plugins={PLUGINS}
        onDragStart={() => onDragging(true)}
        onDragMove={(event) => {
          const { x, y } = pointerIn(event);
          setSpot(spotUnder(x, y));
        }}
        onDragEnd={(event) => {
          onDragging(false);
          setSpot(null);
          if (event.canceled) return;
          const { x, y } = pointerIn(event);
          const to = spotUnder(x, y);
          if (to) onMove(String(event.operation.source?.id), to);
        }}
      >
        {chapters.map((chapter) =>
          chapter.id === editing ? (
            <ChapterField
              key={chapter.id}
              label={`New title of ${chapterTitle(chapter, story)}`}
              title={chapter.title}
              onDone={(title, how) => {
                setEditing(null);
                if (how === "key") focusOn.current = chapter.id;
                if (title !== null) onRename(chapter.id, title);
              }}
            />
          ) : (
            <Row
              key={chapter.id}
              title={chapterTitle(chapter, story)}
              chapter={chapter}
              isChosen={chosen.includes(chapter.id)}
              isFaded={filterColor !== null && chapter.color !== filterColor}
              isReached={reached === chapter.id}
              side={sideOf(spot, chapter.id)}
              onPick={(range) => pick(chapter.id, range)}
              onRename={() => setEditing(chapter.id)}
            />
          ),
        )}
      </DragDropProvider>
    </div>
  );
}

interface RowProps {
  readonly chapter: Chapter;
  readonly title: string;
  readonly isChosen: boolean;
  readonly isFaded: boolean;
  readonly isReached: boolean;
  /** Where the chapter that is being dragged would land. */
  readonly side: "before" | "after" | undefined;
  readonly onPick: (range: boolean) => void;
  readonly onRename: () => void;
}

function Row(props: RowProps) {
  const { chapter, title, isChosen, isFaded, isReached, side, onPick, onRename } = props;
  const { ref } = useDraggable({ id: chapter.id });
  return (
    // The checkbox has the keys, and this only adds Shift to a click on its words.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <label
      ref={ref}
      {...ownPaint(chapter.color)}
      data-chapter={chapter.id}
      data-side={side}
      data-dimmed={isFaded}
      className={styles.row}
      onDoubleClick={onRename}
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

function sideOf(spot: ChapterSpot | null, id: string) {
  if (spot === null) return undefined;
  if ("before" in spot) return spot.before === id ? "before" : undefined;
  return spot.after === id ? "after" : undefined;
}

/** On the upper half of a row, a chapter lands before it. */
function spotUnder(x: number, y: number): ChapterSpot | null {
  const row = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-chapter]");
  const id = row?.dataset.chapter;
  if (!row || id === undefined) return null;
  const { top, height } = row.getBoundingClientRect();
  return y < top + height / 2 ? { before: id } : { after: id };
}
