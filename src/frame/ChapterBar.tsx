import { colorWords } from "../theme/palettes.ts";
import { DragDropProvider, useDraggable } from "@dnd-kit/react";
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { deleteChapter, moveChapter, type ChapterSpot } from "../model/chapters.ts";
import { addChapter, editChapter, type Chapter, type Color, type Story } from "../model/story.ts";
import { chapterTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { choose, NOTHING, type HowToChoose, type Selection } from "../state/selection.ts";
import { ChapterField } from "../ui/ChapterField.tsx";
import { ColorFilter } from "../ui/ColorFilter.tsx";
import { BY_ITSELF, PLUGINS, pointerIn } from "../ui/dragging.ts";
import { ownPaint } from "../ui/paint.ts";
import styles from "./ChapterBar.module.css";
import { DeleteChapter } from "./DeleteChapter.tsx";
import { divisionOf } from "../model/storyKind.ts";

interface ChapterBarProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  /** The chapters that the views show. With none, they show all. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  /** The colour of the chapters that don't fade, or null while none does. */
  readonly filterColor: Color | null;
  readonly onFilterColor: (color: Color | null) => void;
  /** Opens Colours for the chosen chapters. */
  readonly onColor: () => void;
  readonly onSave: () => string | null;
}

const ALL = "all";
const ADD = "add";

/** Chooses which chapters the views show, and adds, names, orders and deletes them. */
export function ChapterBar(props: ChapterBarProps) {
  const { story, change, choice, onChoose, onColor, onSave, filterColor, onFilterColor } = props;
  const { chapters } = story;
  const { chosen } = choice;
  const bar = useRef<HTMLDivElement>(null);
  const focusOn = useRef<string | null>(null);
  const [tabStop, setTabStop] = useState(ALL);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [spot, setSpot] = useState<ChapterSpot | null>(null);
  const order = chapters.map(({ id }) => id);
  const stops = [ALL, ...order];
  const reached = stops.includes(tabStop) ? tabStop : ALL;
  const only = chosen.length === 1 ? order.indexOf(chosen[0]) : -1;
  const doomed = chapters.find(({ id }) => id === deleting);

  function focusTab(id: string) {
    bar.current?.querySelector<HTMLElement>(`[data-stop="${CSS.escape(id)}"]`)?.focus();
  }
  useLayoutEffect(() => {
    if (focusOn.current !== null) focusTab(focusOn.current);
    focusOn.current = null;
  });

  function pick(id: string, how: HowToChoose = {}) {
    setTabStop(id);
    onChoose(id === ALL ? NOTHING : choose(choice, id, order, how));
  }

  function onKeyDown(event: KeyboardEvent) {
    const { target, key, metaKey, ctrlKey, altKey, shiftKey } = event;
    const id = target instanceof HTMLElement ? target.dataset.stop : undefined;
    if (id === undefined || id === ADD || altKey) return;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      pick(id, { toggle: metaKey || ctrlKey, range: shiftKey });
      return;
    }
    const at = stops.indexOf(id);
    const next = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: stops.length - 1,
    }[key];
    if (next === undefined || metaKey || ctrlKey || shiftKey) return;
    event.preventDefault();
    const to = stops[(next + stops.length) % stops.length];
    setTabStop(to);
    focusTab(to);
  }

  function move(id: string, to: ChapterSpot) {
    attempt(story, change, (now) => moveChapter(now, id, to));
  }

  function finishAdding(title: string | null, how: "key" | "left") {
    setEditing(null);
    if (how === "key") focusOn.current = ADD;
    if (title === null || title.trim() === "") return;
    change((now) => addChapter(now, { title: title.trim() }).story);
  }

  function finishNaming(chapter: Chapter, title: string | null, how: "key" | "left") {
    setEditing(null);
    if (how === "key") focusOn.current = chapter.id;
    if (title === null || title.trim() === chapter.title) return;
    attempt(story, change, (now) => editChapter(now, chapter.id, { title: title.trim() }));
  }

  const division = divisionOf(story);
  return (
    <section ref={bar} aria-label={division.Many} data-part="bar" className={styles.bar}>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the tabs take the keys */}
      <div className={styles.tabs} onKeyDown={onKeyDown}>
        <button
          type="button"
          data-stop={ALL}
          aria-pressed={chosen.length === 0}
          tabIndex={reached === ALL ? 0 : -1}
          onClick={() => pick(ALL)}
        >
          All
        </button>
        <DragDropProvider
          sensors={BY_ITSELF}
          plugins={PLUGINS}
          onDragMove={(event) => {
            const { x, y } = pointerIn(event);
            setSpot(spotUnder(x, y));
          }}
          onDragEnd={(event) => {
            setSpot(null);
            if (event.canceled) return;
            const { x, y } = pointerIn(event);
            const to = spotUnder(x, y);
            if (to) move(String(event.operation.source?.id), to);
          }}
        >
          {chapters.map((chapter) =>
            chapter.id === editing ? (
              <ChapterField
                key={chapter.id}
                label={`New title of ${chapterTitle(chapter, story)}`}
                title={chapter.title}
                onDone={(title, how) => finishNaming(chapter, title, how)}
              />
            ) : (
              <ChapterTab
                key={chapter.id}
                title={chapterTitle(chapter, story)}
                chapter={chapter}
                isChosen={chosen.includes(chapter.id)}
                isFaded={filterColor !== null && chapter.color !== filterColor}
                isReached={reached === chapter.id}
                side={sideOf(spot, chapter.id)}
                onClick={(event) =>
                  pick(chapter.id, {
                    toggle: event.metaKey || event.ctrlKey,
                    range: event.shiftKey,
                  })
                }
                onRename={() => setEditing(chapter.id)}
                onDelete={chapters.length > 1 ? () => setDeleting(chapter.id) : null}
              />
            ),
          )}
        </DragDropProvider>
        {editing === ADD ? (
          <ChapterField
            label={`Title of the new ${division.one}`}
            title=""
            placeholder={`${division.One} title...`}
            onDone={finishAdding}
          />
        ) : (
          <button
            type="button"
            data-stop={ADD}
            aria-label={`Add ${division.a}`}
            onClick={() => setEditing(ADD)}
          >
            +
          </button>
        )}
      </div>
      <ColorFilter
        things={division.many}
        colors={chapters.map(({ color }) => color)}
        chosen={filterColor}
        onChoose={onFilterColor}
        others="dimmed"
      />
      {chosen.length > 0 && (
        <fieldset
          aria-label={`The chosen ${only >= 0 ? division.one : division.many}`}
          className={styles.tools}
        >
          <button type="button" onClick={onColor}>
            Colour
          </button>
          {only >= 0 && (
            <>
              <button type="button" onClick={() => setEditing(order[only])}>
                Rename
              </button>
              <button
                type="button"
                disabled={only === 0}
                onClick={() => move(order[only], { before: order[only - 1] })}
              >
                Move earlier
              </button>
              <button
                type="button"
                disabled={only === order.length - 1}
                onClick={() => move(order[only], { after: order[only + 1] })}
              >
                Move later
              </button>
              {chapters.length > 1 && (
                <button type="button" onClick={() => setDeleting(order[only])}>
                  Delete
                </button>
              )}
            </>
          )}
        </fieldset>
      )}
      {doomed && (
        <DeleteChapter
          story={story}
          chapter={doomed}
          onSave={onSave}
          onClose={() => setDeleting(null)}
          onDelete={() => {
            const { id } = doomed;
            setDeleting(null);
            focusOn.current = ALL;
            setTabStop(ALL);
            const edit = attempt(story, change, (now) => deleteChapter(now, id));
            // Otherwise Undo would choose it again.
            if (edit.ok) onChoose({ ...choice, chosen: chosen.filter((other) => other !== id) });
          }}
        />
      )}
    </section>
  );
}

interface ChapterTabProps {
  readonly chapter: Chapter;
  readonly title: string;
  readonly isChosen: boolean;
  readonly isFaded: boolean;
  readonly isReached: boolean;
  /** Where the chapter that is being dragged would land. */
  readonly side: "before" | "after" | undefined;
  readonly onClick: (event: MouseEvent) => void;
  readonly onRename: () => void;
  readonly onDelete: (() => void) | null;
}

function ChapterTab(props: ChapterTabProps) {
  const { chapter, title, isChosen, isFaded, isReached, side } = props;
  const { onClick, onRename, onDelete } = props;
  const { ref, handleRef } = useDraggable({ id: chapter.id });
  return (
    <span
      ref={ref}
      {...ownPaint(chapter.color)}
      data-chapter={chapter.id}
      data-side={side}
      data-dimmed={isFaded}
      className={styles.tab}
    >
      <button
        ref={handleRef}
        type="button"
        data-stop={chapter.id}
        aria-pressed={isChosen}
        title={colorWords(chapter.color) || undefined}
        tabIndex={isReached ? 0 : -1}
        onClick={onClick}
        onDoubleClick={onRename}
      >
        {title}
      </button>
      {onDelete && (
        // The keys and a finger have a button beside the tabs, once the chapter is chosen.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          title={`Delete ${title}`}
          className={styles.delete}
          onClick={onDelete}
        >
          ×
        </button>
      )}
    </span>
  );
}

function sideOf(spot: ChapterSpot | null, id: string) {
  if (spot === null) return undefined;
  if ("before" in spot) return spot.before === id ? "before" : undefined;
  return spot.after === id ? "after" : undefined;
}

/** On the left half of a tab, a chapter lands before it. */
function spotUnder(x: number, y: number): ChapterSpot | null {
  const tab = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-chapter]");
  const id = tab?.dataset.chapter;
  if (!tab || id === undefined) return null;
  const { left, width } = tab.getBoundingClientRect();
  return x < left + width / 2 ? { before: id } : { after: id };
}
