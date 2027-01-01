import { clearStamps } from "../model/stamps.ts";
import type { Story, StoryEdit } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";

/** What stands where the stamps would, and the button for it. Nothing adds them by itself. */
export const NO_STAMPS = "This story has no stamps. Every tag of the type Utility is one.";
export const ADD_USUAL = "Add the usual stamps";

/**
 * Puts stamps on scenes or takes them off, from wherever that is done, and counts it once for all of
 * the scenes.
 */
export function stampScenes<Thing>(
  story: Story,
  change: ViewProps["change"],
  run: (story: Story) => StoryEdit<Thing>,
): StoryEdit<Thing> {
  const edit = attempt(story, change, run);
  if (edit.ok && edit.story !== story) count("stamp.use");
  return edit;
}

/** Takes every stamp off every scene. */
export function clearAll(story: Story, change: ViewProps["change"]) {
  if (clearStamps(story) === story) return;
  // Undo brings back just these, and not also a stamp that was put on a moment before.
  change(clearStamps, true);
  count("stamp.use");
}
