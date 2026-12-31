import { recolor } from "../model/recolor.ts";
import { editChapter, type Story } from "../model/story.ts";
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
  return attempt(story, change, (now) => {
    let done = saveOne(now, first);
    for (const each of others) if (done.ok) done = saveOne(done.story, each);
    return done;
  }).ok;
}

function saveOne(story: Story, { id, draft: { title, notes, color } }: Drafts) {
  const chapter = id ?? "";
  // Only what was changed there, since the rest can have changed elsewhere.
  const done = editChapter(story, chapter, {
    ...(title && { title: title.to.trim() }),
    ...(notes && { notes: notes.to }),
  });
  return done.ok && color ? recolor(done.story, "chapters", [chapter], color.to) : done;
}
