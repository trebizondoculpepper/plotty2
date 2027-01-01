import { partOf } from "../model/placement.ts";
import { useContext, useLayoutEffect, useRef } from "react";
import { deleteChapters, moveChapter, type ChapterPlace } from "../model/chapters.ts";
import { addSceneAt } from "../model/sceneOrder.ts";
import { chapterMoveWords } from "../ui/sceneMoves.ts";
import { recolor, sharedColor } from "../model/recolor.ts";
import type { Chapter, Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { attempt } from "../state/attempt.ts";
import type { Selection } from "../state/selection.ts";
import { chapterAt, chapterOnPage } from "../ui/chapterOnPage.ts";
import type { ColorItem } from "../ui/ColorSubmenu.tsx";
import { SceneMenu } from "../ui/SceneMenu.tsx";
import { count } from "../ui/words.ts";
import { GetInfoContext, getInfoItem } from "../ui/getInfo.ts";
import { IdeaLightsContext } from "../ui/ideaLights.ts";
import { LinkIdea } from "../ui/LinkIdea.tsx";
import { AddNote } from "../ui/AddNote.tsx";
import { chapterTitle } from "../model/titles.ts";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import { DeleteChapter } from "./DeleteChapter.tsx";
import { MoveChapter } from "./MoveChapter.tsx";
import { NewRelationship } from "../ui/NewRelationship.tsx";
import { RELATE } from "../ui/relate.ts";
import { canHaveFocus } from "../ui/canHaveFocus.ts";

/** What is open for a chapter: its menu at a point of the window, or a question about it. */
export type ChapterTask = { readonly id: string } & (
  | { readonly what: "menu"; readonly x: number; readonly y: number }
  /** It is one of those to delete. */
  | { readonly what: "delete"; readonly ids: readonly string[] }
  | { readonly what: "move" }
  | { readonly what: "idea"; readonly isNew: boolean }
  /** It is one of those to connect. */
  | { readonly what: "relate"; readonly ids: readonly string[] }
);

interface ChapterActionsProps {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly task: ChapterTask | null;
  readonly onTask: (task: ChapterTask | null) => void;
  /** Opens its Inspector. */
  readonly onInspect: (id: string) => void;
  /** Opens a scene that was just added. */
  readonly onOpenScene: (id: string) => void;
  /** Those that are selected in the view, if it can do that. */
  readonly selected: readonly string[];
  /** From now on each click there adds a chapter or takes it out. */
  readonly onSelectSeveral: () => void;
  /** The chapters that the views show. */
  readonly choice: Selection;
  readonly onChoose: (choice: Selection) => void;
  /** Says what came of it. */
  readonly onSaid: (words: string) => void;
  /** Takes the focus when no chapter is there for it. */
  readonly focusElsewhere: () => void;
}

/** The menu of a chapter, which any view opens, and what it leads to. */
export function ChapterActions(props: ChapterActionsProps) {
  const { story, change, task, onTask, onInspect, choice, onChoose, onSaid } = props;
  const { selected, focusElsewhere } = props;
  /** Those of the book, or those outside it: the list that has this one. */
  const chapters = story[(task && partOf(story, task.id)) ?? "chapters"];
  const at = chapters.findIndex(({ id }) => id === task?.id);
  const chapter = at < 0 ? undefined : chapters[at];
  const lights = useContext(IdeaLightsContext);
  const getInfo = useContext(GetInfoContext);
  const afterMenu = useAfterClosing(task?.what === "menu");
  /** What had the focus when the menu opened. */
  const from = useRef<Element | null>(null);
  /** The chapter that gets the focus once the page shows the change. It is empty if there is none. */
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
  const all = [...story.chapters, ...story.unplacedChapters];
  const close = () => onTask(null);

  function move(to: ChapterPlace) {
    const edit = attempt(story, change, (now) => moveChapter(now, id, to));
    if (!edit.ok) return;
    onSaid(chapterMoveWords(edit.story, edit.thing));
    // In a book of which only some chapters show, one that comes in shows too.
    const isIn = edit.story.chapters.some((one) => one.id === id);
    if (isIn && choice.chosen.length > 0 && !choice.chosen.includes(id)) {
      onChoose({ ...choice, chosen: [...choice.chosen, id] });
    }
  }

  function addScene() {
    const edit = attempt(story, change, (now) => addSceneAt(now, { endOf: id }));
    if (edit.ok) props.onOpenScene(edit.thing.id);
  }

  function colorItem(colored: readonly Chapter[]): ColorItem {
    return {
      label:
        colored.length > 1
          ? `Change colour of ${count(colored.length, division.one)}`
          : "Change colour",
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
    };
  }

  function relateItem(related: readonly Chapter[]) {
    const ids = related.map((each) => each.id);
    return { label: RELATE, run: () => open(() => onTask({ what: "relate", id, ids })) };
  }

  /** What the menu was opened from. A finger that holds a heading doesn't give it the focus. */
  function opener() {
    const before = from.current;
    const isOwn = chapterAt(before) === id || before?.matches("[data-opens-other]");
    return isOwn && canHaveFocus(before) ? before : chapterOnPage(id);
  }

  /** What opens a window, which gives the focus back to the chapter. */
  function open(run: () => void) {
    afterMenu(() => {
      opener()?.focus();
      run();
    });
  }

  if (task.what === "move") {
    return (
      <MoveChapter
        story={story}
        chapter={chapter}
        onClose={close}
        onMove={(spot) => {
          close();
          next.current = id;
          move(spot);
        }}
      />
    );
  }
  if (task.what === "idea") {
    const IdeaWindow = task.isNew ? AddNote : LinkIdea;
    return (
      <IdeaWindow
        story={story}
        change={change}
        link={{ kind: "chapter", id }}
        name={chapterTitle(chapter, story)}
        onSaid={onSaid}
        onClose={close}
      />
    );
  }
  if (task.what === "relate") {
    return (
      <NewRelationship
        story={story}
        change={change}
        ids={task.ids}
        onSaid={onSaid}
        onClose={close}
      />
    );
  }
  if (task.what === "delete") {
    return (
      <DeleteChapter
        story={story}
        chapters={all.filter((one) => task.ids.includes(one.id))}
        onClose={close}
        onDelete={() => {
          close();
          const { ids } = task;
          const edit = attempt(story, change, (now) => deleteChapters(now, ids));
          if (!edit.ok) return;
          const isLeft = (one: Chapter) => !ids.includes(one.id);
          // Beside the first of them, whichever one the menu was opened at.
          const first = all.findIndex((one) => !isLeft(one));
          const list = story[partOf(story, all[first].id) ?? "chapters"];
          const place = list.indexOf(all[first]);
          // Without any left in its list, the focus goes elsewhere.
          const beside = list.slice(place).find(isLeft) ?? list.findLast(isLeft);
          next.current = beside?.id ?? "";
          // Otherwise Undo would choose it again.
          onChoose({ ...choice, chosen: choice.chosen.filter((other) => !ids.includes(other)) });
        }}
      />
    );
  }
  const group = selected.includes(id) ? all.filter((one) => selected.includes(one.id)) : [];
  if (group.length > 1) {
    const ids = group.map((one) => one.id);
    return (
      <SceneMenu
        of={division.One}
        x={task.x}
        y={task.y}
        items={{
          actions: [
            relateItem(group),
            colorItem(group),
            {
              label: `Delete ${count(ids.length, division.one)}…`,
              isDisabled: story.chapters.every((one) => ids.includes(one.id)),
              run: () => open(() => onTask({ what: "delete", id, ids })),
            },
          ],
        }}
        onClose={close}
        focusAfter={opener}
      />
    );
  }
  const ideas = lights.counts.get(id) ?? 0;
  const isPlaced = story.chapters.includes(chapter);
  // Where chapters can be selected, that says which ones the menu is for.
  const isOneOfSeveral =
    group.length === 0 && choice.chosen.length > 1 && choice.chosen.includes(id);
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
            run: () => open(() => onInspect(id)),
          },
          ...(ideas > 0
            ? [
                {
                  label: `Linked ideas (${ideas})`,
                  run: () => open(() => lights.onOpen({ kind: "chapter", id })),
                },
              ]
            : []),
          // In the book each view has a "+" for it.
          ...(isPlaced ? [] : [{ label: "Add scene", run: () => afterMenu(addScene) }]),
          {
            label: "Add note…",
            run: () => open(() => onTask({ what: "idea", id, isNew: true })),
          },
          {
            label: "Link existing idea…",
            run: () => open(() => onTask({ what: "idea", id, isNew: false })),
          },
          ...(colored.length > 1 ? [relateItem(colored)] : []),
          colorItem(colored),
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
          // For a finger, which has no keys to hold.
          ...(group.length === 1 && all.length > 1
            ? [
                {
                  label: `Select several ${division.many}`,
                  run() {
                    props.onSelectSeveral();
                    onSaid(
                      `Each ${division.one} that you press is added or taken out. An empty place ends it.`,
                    );
                  },
                },
              ]
            : []),
          { label: "Move to…", run: () => open(() => onTask({ what: "move", id })) },
          { ...getInfoItem(!isOneOfSeveral), run: () => open(() => getInfo("chapter", id)) },
          {
            label: "Delete…",
            isDisabled: isPlaced && chapters.length === 1,
            run: () => open(() => onTask({ what: "delete", id, ids: [id] })),
          },
        ],
      }}
      onClose={close}
      focusAfter={opener}
    />
  );
}
