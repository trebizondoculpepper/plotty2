import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Popover } from "react-aria-components/Popover";
import { addChapter, type Color, type Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle } from "../model/titles.ts";
import type { Selection } from "../state/selection.ts";
import { ChapterField } from "../ui/ChapterField.tsx";
import { ColorFilter } from "../ui/ColorFilter.tsx";
import menu from "../ui/SceneMenu.module.css";
import styles from "./ChapterBar.module.css";
import { ChapterList } from "./ChapterList.tsx";
import { ALL } from "./chapterStops.ts";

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
  /** The button that opens the list. */
  readonly chooser: RefObject<HTMLButtonElement | null>;
}

/** Chooses which chapters the views show, and adds one. */
export function ChapterBar(props: ChapterBarProps) {
  const { story, change, choice, onChoose, openAt, onOpenAt } = props;
  const { filterColor, onFilterColor, chooser } = props;
  const { chapters } = story;
  const { chosen } = choice;
  const add = useRef<HTMLButtonElement>(null);
  /** What takes the focus once it is there again. */
  const focusOn = useRef<typeof add | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const titlesId = useId();
  const division = divisionOf(story);
  const at = chosen.length === 1 ? chapters.findIndex(({ id }) => id === chosen[0]) : -1;
  const only = at < 0 ? undefined : chapters[at];
  const titles = chapters
    .filter(({ id }) => chosen.includes(id))
    .map((chapter) => chapterTitle(chapter, story));

  useLayoutEffect(() => {
    focusOn.current?.current?.focus();
    focusOn.current = null;
  });

  function summary() {
    if (chosen.length === 0) return "All";
    return only ? titles[0] : `${chosen.length} of ${chapters.length}`;
  }

  return (
    <section aria-label={division.Many} data-part="bar" className={styles.bar}>
      <button
        ref={chooser}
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
        onOpenChange={(isOpen) => {
          if (!isOpen) onOpenAt(null);
        }}
        triggerRef={chooser}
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
        />
      </Popover>
      {isAdding ? (
        <ChapterField
          label={`Title of the new ${division.one}`}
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
    </section>
  );
}
