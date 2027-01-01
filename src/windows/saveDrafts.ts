import { goalOf, setGoal } from "../model/goal.ts";
import { allChapters } from "../model/placement.ts";
import { recolor } from "../model/recolor.ts";
import { editChapter, type Story, type StoryEdit } from "../model/story.ts";
import { countGoal } from "../ui/keepGoal.ts";
import { attempt } from "../state/attempt.ts";
import type { ChapterDraft } from "../state/inspectors.ts";
import type { ViewProps } from "../view.ts";

interface Drafts {
  /** The chapter. */
  readonly id: string | null;
  readonly draft: ChapterDraft;
}

/** Puts what was changed in chapters into the story, as one step for Undo. Says whether it could. */
export function saveDrafts(
  story: Story,
  change: ViewProps["change"],
  all: readonly Drafts[],
): boolean {
  const [first, ...others] = all;
  if (first === undefined) return true;
  const { ok } = attempt(story, change, (now) => {
    let done = saveOne(now, first);
    for (const each of others) if (done.ok) done = saveOne(done.story, each);
    return done;
  });
  for (const { id, draft } of ok ? all : []) {
    const chapter = allChapters(story).find((each) => each.id === id);
    if (chapter && draft.goal) countGoal(goalOf(chapter), draft.goal.to);
  }
  return ok;
}

function saveOne(
  story: Story,
  { id, draft: { title, color, goal } }: Drafts,
): StoryEdit<unknown, "missing" | "goal"> {
  const chapter = id ?? "";
  // Only what was changed there, since the rest can have changed elsewhere.
  const titled = editChapter(story, chapter, {
    ...(title && { title: title.to.trim() }),
  });
  const done = titled.ok && color ? recolor(titled.story, "chapters", [chapter], color.to) : titled;
  return done.ok && goal ? setGoal(done.story, { kind: "chapter", id: chapter }, goal.to) : done;
}
