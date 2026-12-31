import { keepAngles } from "../model/sceneOrder.ts";
import type { Story } from "../model/story.ts";

/** Changes that are closer together than this, in milliseconds, are undone together. */
const TOGETHER = 700;
const MOST_STEPS = 100;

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

/** Changes the story at a time in milliseconds. An edit that gives the same story is no step. */
export function changeStory(history: History, edit: (story: Story) => Story, at: number): History {
  const { past, story: before, changedAt } = history;
  const edited = edit(before);
  if (edited === before) return history;
  const story = keepAngles(before, edited);
  if (story !== originOf(before)) origins.set(story, originOf(before));
  const together = changedAt !== null && at - changedAt < TOGETHER;
  return {
    past: together ? past : [...past, before].slice(-MOST_STEPS),
    story,
    future: [],
    changedAt: at,
  };
}

/** Puts another story in place of this one, as a step of its own however fast it follows. */
export function replaceStory({ past, story: before }: History, story: Story): History {
  return { past: [...past, before].slice(-MOST_STEPS), story, future: [], changedAt: null };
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
