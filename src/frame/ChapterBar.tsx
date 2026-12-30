import { useId, useLayoutEffect, useRef, useState } from "react";
import { Popover } from "react-aria-components/Popover";
import { deleteChapter, moveChapter, type ChapterSpot } from "../model/chapters.ts";
import { addChapter, editChapter, type Color, type Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import type { Selection } from "../state/selection.ts";
import { ChapterField } from "../ui/ChapterField.tsx";
import { ColorFilter } from "../ui/ColorFilter.tsx";
import menu from "../ui/SceneMenu.module.css";
import styles from "./ChapterBar.module.css";
import { ChapterList } from "./ChapterList.tsx";
import { ALL } from "./chapterStops.ts";
import { DeleteChapter } from "./DeleteChapter.tsx";

interface ChapterBarProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  /** The chapters that the views show. With none, they show all. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  /** Where the focus is in the open list: a chapter, or all of them. Null while it is closed. */
  readonly openAt: string | null;
  readonly onOpenAt: (at: string | null) => void;
  /** The colour of the chapters that don't fade, or null while none does. */
  readonly filterColor: Color | null;
  readonly onFilterColor: (color: Color | null) => void;
  /** Opens Colours for the chosen chapters. */
  readonly onColor: () => void;
  readonly onSave: () => string | null;
}

/** Chooses which chapters the views show, and adds, names, orders and deletes them. */
export function ChapterBar(props: ChapterBarProps) {
  const { story, change, choice, onChoose, openAt, onOpenAt, onColor, onSave } = props;
  const { filterColor, onFilterColor } = props;
  const { chapters } = story;
  const { chosen } = choice;
  const list = useRef<HTMLButtonElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const rename = useRef<HTMLButtonElement>(null);
  /** What takes the focus once it is there again. */
  const focusOn = useRef<typeof add | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isNaming, setIsNaming] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const titlesId = useId();
  const division = divisionOf(story);
  const at = chosen.length === 1 ? chapters.findIndex(({ id }) => id === chosen[0]) : -1;
  const only = at < 0 ? undefined : chapters[at];
  const doomed = chapters.find(({ id }) => id === deleting);
  const titles = chapters
    .filter(({ id }) => chosen.includes(id))
    .map((chapter) => chapterTitle(chapter, story));

  useLayoutEffect(() => {
    focusOn.current?.current?.focus();
    focusOn.current = null;
  });

  function move(id: string, to: ChapterSpot) {
    attempt(story, change, (now) => moveChapter(now, id, to));
  }

  function giveTitle(id: string, title: string) {
    if (title.trim() === chapters.find((each) => each.id === id)?.title) return;
    attempt(story, change, (now) => editChapter(now, id, { title: title.trim() }));
  }

  function summary() {
    if (chosen.length === 0) return "All";
    return only ? titles[0] : `${chosen.length} of ${chapters.length}`;
  }

  return (
    <section aria-label={division.Many} data-part="bar" className={styles.bar}>
      <button
        ref={list}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={openAt !== null}
        aria-describedby={titles.length > 1 ? titlesId : undefined}
        title={titles.join(", ") || undefined}
        className={styles.chooser}
        onClick={() => onOpenAt(chapters.find(({ id }) => chosen.includes(id))?.id ?? ALL)}
      >
        <span>
          {division.Many}: {summary()}
        </span>
        <span aria-hidden="true">▾</span>
      </button>
      {titles.length > 1 && (
        <span id={titlesId} hidden>
          {titles.join(", ")}
        </span>
      )}
      <Popover
        isOpen={openAt !== null}
        // Escape ends the drag then.
        isKeyboardDismissDisabled={isDragging}
        onOpenChange={(isOpen) => {
          if (!isOpen) onOpenAt(null);
        }}
        triggerRef={list}
        placement="bottom start"
        aria-label={`Choose ${division.many}`}
        className={menu.popover}
      >
        <ChapterList
          story={story}
          choice={choice}
          onChoose={onChoose}
          filterColor={filterColor}
          at={openAt ?? ALL}
          onAt={onOpenAt}
          onRename={giveTitle}
          onMove={move}
          onDragging={setIsDragging}
        />
      </Popover>
      {isAdding ? (
        <ChapterField
          label={`Title of the new ${division.one}`}
          title=""
          placeholder={`${division.One} title...`}
          onDone={(title, how) => {
            setIsAdding(false);
            if (how === "key") focusOn.current = add;
            if (title === null || title.trim() === "") return;
            change((now) => addChapter(now, { title: title.trim() }).story);
          }}
        />
      ) : (
        <button
          ref={add}
          type="button"
          aria-label={`Add ${division.a}`}
          onClick={() => setIsAdding(true)}
        >
          +
        </button>
      )}
      <ColorFilter
        things={division.many}
        colors={chapters.map(({ color }) => color)}
        chosen={filterColor}
        onChoose={onFilterColor}
        others="dimmed"
      />
      {chosen.length > 0 && (
        <fieldset
          aria-label={`The chosen ${only ? division.one : division.many}`}
          className={styles.tools}
        >
          <button type="button" onClick={onColor}>
            Colour
          </button>
          {only && (
            <>
              {isNaming ? (
                <ChapterField
                  label={`New title of ${titles[0]}`}
                  title={only.title}
                  onDone={(title, how) => {
                    setIsNaming(false);
                    if (how === "key") focusOn.current = rename;
                    if (title !== null) giveTitle(only.id, title);
                  }}
                />
              ) : (
                <button ref={rename} type="button" onClick={() => setIsNaming(true)}>
                  Rename
                </button>
              )}
              <button
                type="button"
                disabled={at === 0}
                onClick={() => move(only.id, { before: chapters[at - 1].id })}
              >
                Move earlier
              </button>
              <button
                type="button"
                disabled={at === chapters.length - 1}
                onClick={() => move(only.id, { after: chapters[at + 1].id })}
              >
                Move later
              </button>
              {chapters.length > 1 && (
                <button type="button" onClick={() => setDeleting(only.id)}>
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
            focusOn.current = list;
            const edit = attempt(story, change, (now) => deleteChapter(now, id));
            // Otherwise Undo would choose it again.
            if (edit.ok) onChoose({ ...choice, chosen: chosen.filter((other) => other !== id) });
          }}
        />
      )}
    </section>
  );
}
