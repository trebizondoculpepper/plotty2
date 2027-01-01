import { setGoal, type Goal, type GoalOf } from "../model/goal.ts";
import type { Story } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";

/** Keeps the target of the story or of a scene. `before` is the one that the author saw. */
export function keepGoal(
  story: Story,
  change: ViewProps["change"],
  of: GoalOf,
  before: Goal | null,
  goal: Goal | null,
): void {
  const done = attempt(story, change, (now) => setGoal(now, of, goal));
  if (done.ok) countGoal(before, goal);
}

/** Another number or unit for a target that is there isn't another use. */
export function countGoal(before: Goal | null, goal: Goal | null): void {
  if (before === null && goal !== null) count("target.set");
}
