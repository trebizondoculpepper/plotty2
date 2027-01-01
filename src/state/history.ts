import { keepAngles } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";

/** Changes that are closer together than this, in milliseconds, are undone together. */
const TOGETHER = 700;

/** The story and what it was before. Choices that belong to the device are never in here. */
export interface History {
  readonly past: readonly Story[];
  readonly story: Story;
  readonly future: readonly Story[];
  /** When the story last changed, or null when the next change is a step of its own. */
  readonly changedAt: number | null;
}

/** For each story that came of changes to another, that other one. */
const origins = new WeakMap<Story, Story>();

/** The story that this one began as: a new one, or one that was opened. It tells two books apart. */
export function originOf(story: Story): Story {
  return origins.get(story) ?? story;
}

export function newHistory(story: Story): History {
  return { past: [], story, future: [], changedAt: null };
}

/** A history as it was before the page closed. All its stories are one book, and `at` is the one now. */
export function restoredHistory(stories: readonly Story[], at: number): History {
  for (const story of stories.slice(1)) origins.set(story, stories[0]);
  return {
    past: stories.slice(0, at),
    story: stories[at],
    future: stories.slice(at + 1),
    changedAt: null,
  };
}

/** The part of a history that is about the book that is open, and not about one before or after it. */
export function ofThisBook({ past, story, future }: Pick<History, "past" | "story" | "future">): {
  readonly stories: readonly Story[];
  readonly at: number;
} {
  const isOther = (each: Story) => originOf(each) !== originOf(story);
  const own = past.slice(past.findLastIndex(isOther) + 1);
  const end = future.findIndex(isOther);
  const after = end < 0 ? future : future.slice(0, end);
  return { stories: [...own, story, ...after], at: own.length };
}

/**
 * Changes the story at a time in milliseconds. An edit that gives the same story is no step. One
 * that stands alone is a step of its own, however soon it follows another or is followed.
 */
export function changeStory(
  history: History,
  edit: (story: Story) => Story,
  at: number,
  isAlone = false,
): History {
  const { past, story: before, changedAt } = history;
  const edited = edit(before);
  if (edited === before) return history;
  const story = keepAngles(before, edited);
  if (story !== originOf(before)) origins.set(story, originOf(before));
  const together = !isAlone && changedAt !== null && at - changedAt < TOGETHER;
  return {
    past: together ? past : [...past, before],
    story,
    future: [],
    changedAt: isAlone ? null : at,
  };
}

/**
 * Puts another story in place of this one, as a step of its own however fast it follows. One that
 * comes with a history of its own has that first. The story before it comes after its first version.
 */
export function replaceStory(
  { past, story: before }: History,
  story: Story,
  own: History = newHistory(story),
): History {
  return { ...own, past: [...past, before, ...own.past], story };
}

export function undo(history: History): History {
  const { past, story, future } = history;
  const before = past.at(-1);
  if (!before) return history;
  return { past: past.slice(0, -1), story: before, future: [story, ...future], changedAt: null };
}

export function redo(history: History): History {
  const { past, story, future } = history;
  const [after, ...rest] = future;
  if (!after) return history;
  return { past: [...past, story], story: after, future: rest, changedAt: null };
}
