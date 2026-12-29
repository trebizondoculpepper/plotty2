import type { Story, StoryEdit } from "../model/story.ts";

/**
 * Tries an edit on the story that shows, and makes the change unless it is refused. The result
 * says why it was refused, or what it made.
 */
export function attempt<Thing, Problem>(
  story: Story,
  change: (edit: (story: Story) => Story) => void,
  run: (story: Story) => StoryEdit<Thing, Problem>,
): StoryEdit<Thing, Problem> {
  const edit = run(story);
  if (edit.ok) {
    change((now) => {
      if (now === story) return edit.story;
      // Something else changed the story in the meantime.
      const later = run(now);
      return later.ok ? later.story : now;
    });
  }
  return edit;
}
