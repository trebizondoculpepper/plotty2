import type { Story } from "../model/story.ts";

/** What History says about each step, by the story before the step. */
const entries = new WeakMap<Story, readonly string[]>();

/** The ids of the entries in History that are about the step after this story. */
export function entriesOf(before: Story): readonly string[] {
  return entries.get(before) ?? [];
}

export function keepEntries(before: Story, ids: readonly string[]): void {
  entries.set(before, ids);
}
