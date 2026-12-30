import { partOf } from "../model/placement.ts";
import { useLayoutEffect, useRef } from "react";
import { deleteChapter, moveChapter, type ChapterSpot } from "../model/chapters.ts";
import { chapterMoveWords } from "../ui/sceneMoves.ts";
import { recolor, sharedColor } from "../model/recolor.ts";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { attempt } from "../state/attempt.ts";
import type { Selection } from "../state/selection.ts";
import { chapterAt, chapterOnPage } from "../ui/chapterOnPage.ts";
import { SceneMenu } from "../ui/SceneMenu.tsx";
import { count } from "../ui/words.ts";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import { ChapterInspector } from "./ChapterInspector.tsx";
import { DeleteChapter } from "./DeleteChapter.tsx";
import { canHaveFocus } from "../ui/canHaveFocus.ts";

/** What is open for a chapter: its menu at a point of the window, its inspector, or the question before it is deleted. */
export type ChapterTask = { readonly id: string } & (
  | { readonly what: "menu"; readonly x: number; readonly y: number }
  | { readonly what: "inspector" }
  | { readonly what: "delete" }
);

interface ChapterActionsProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly task: ChapterTask | null;
  readonly onTask: (task: ChapterTask | null) => void;
  /** The chapters that the views show. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  readonly onSave: () => string | null;
  /** Says what came of it. */
  readonly onSaid: (words: string) => void;
  /** Takes the focus when no chapter is there for it. */
  readonly focusElsewhere: () => void;
}

/** The menu of a chapter, which any view opens, and what it leads to. */
export function ChapterActions(props: ChapterActionsProps) {
  const { story, change, task, onTask, choice, onChoose, onSave, onSaid } = props;
  const { focusElsewhere } = props;
  /** Those of the book, or those outside it: the list that has this one. */
  const chapters = story[(task && partOf(story, task.id)) ?? "chapters"];
  const at = chapters.findIndex(({ id }) => id === task?.id);
  const chapter = at < 0 ? undefined : chapters[at];
  const afterMenu = useAfterClosing(task?.what === "menu");
  /** What had the focus when the menu opened. */
  const from = useRef<Element | null>(null);
  /** The chapter that gets the focus once the page shows the story without the one that was deleted. */
  const next = useRef<string | null>(null);

  const isMenu = task?.what === "menu";
  useLayoutEffect(() => {
    if (isMenu) from.current = document.activeElement;
  }, [isMenu]);
  useLayoutEffect(() => {
    if (next.current === null) return;
    const heading = chapterOnPage(next.current);
    if (heading) heading.focus();
    else focusElsewhere();
    next.current = null;
  });

  if (!task || !chapter) return null;
  const { id } = chapter;
  const division = divisionOf(story);
  const close = () => onTask(null);

  function move(to: ChapterSpot) {
    const edit = attempt(story, change, (now) => moveChapter(now, id, to));
    if (!edit.ok) return;
    onSaid(chapterMoveWords(edit.story, edit.thing));
  }

  /** What the menu was opened from. A finger that holds a heading doesn't give it the focus. */
  function opener() {
    const before = from.current;
    return canHaveFocus(before) && chapterAt(before) === id ? before : chapterOnPage(id);
  }

  /** What opens a window, which gives the focus back to the chapter. */
  function open(run: () => void) {
    afterMenu(() => {
      opener()?.focus();
      run();
    });
  }

  if (task.what === "inspector") {
    return <ChapterInspector story={story} change={change} chapter={chapter} onClose={close} />;
  }
  if (task.what === "delete") {
    return (
      <DeleteChapter
        story={story}
        chapter={chapter}
        onSave={onSave}
        onClose={close}
        onDelete={() => {
          close();
          const edit = attempt(story, change, (now) => deleteChapter(now, id));
          if (!edit.ok) return;
          next.current = (chapters[at + 1] ?? chapters[at - 1]).id;
          // Otherwise Undo would choose it again.
          onChoose({ ...choice, chosen: choice.chosen.filter((other) => other !== id) });
        }}
      />
    );
  }
  const isOneOfSeveral = choice.chosen.length > 1 && choice.chosen.includes(id);
  const colored = isOneOfSeveral
    ? chapters.filter((each) => choice.chosen.includes(each.id))
    : [chapter];
  return (
    <SceneMenu
      of={division.One}
      x={task.x}
      y={task.y}
      items={{
        actions: [
          {
            label: `${division.One} Inspector`,
            run: () => open(() => onTask({ what: "inspector", id })),
          },
          {
            label: isOneOfSeveral ? `Colour ${count(colored.length, division.one)}` : "Colour",
            none: "No colour",
            color: sharedColor(colored),
            pick: (color) =>
              attempt(story, change, (now) =>
                recolor(
                  now,
                  "chapters",
                  colored.map((each) => each.id),
                  color,
                ),
              ),
          },
          {
            label: "Move earlier",
            isDisabled: at === 0,
            run: () => move({ before: chapters[at - 1].id }),
          },
          {
            label: "Move later",
            isDisabled: at === chapters.length - 1,
            run: () => move({ after: chapters[at + 1].id }),
          },
          {
            label: "Delete…",
            isDisabled: chapters.length === 1,
            run: () => open(() => onTask({ what: "delete", id })),
          },
        ],
      }}
      onClose={close}
      focusAfter={opener}
    />
  );
}
