import type { Story, StoryEdit } from "../model/story.ts";

/** What an edit gives, for a test in which it must not be refused. */
export function done<Thing>(edit: StoryEdit<Thing, string>): { story: Story; thing: Thing } {
  if (!edit.ok) throw new Error(`Refused: ${edit.problem}`);
  return edit;
}
