/**
 * Everything that is ever counted. The names are fixed, so that nothing about a story gets into one.
 * What counts as one use of each is in `doc/usage.md`, and a new one goes there too.
 */
export const USES = [
  "app.start",
  "view.story",
  "view.wheel",
  "view.scenes",
  "view.ideas",
  "view.threads",
  "view.encounters",
  "view.intensity",
  "view.text",
  "view.tags",
  "scene.open",
  "wheel.both",
  "wheel.controls",
  "wheel.unplaced",
  "target.set",
  "tags.type",
  "tags.color",
  "idea.belong.scene",
  "idea.belong.chapter",
  "idea.belong.book",
  "idea.unlink",
  "idea.relate",
  "jotter.add",
  "note.link",
  "note.unlink",
  "notes.float",
  "threads.selection",
  "note.detach",
  "inspector.keep",
  "inspector.follow",
  "inspector.collapse",
  "inspector.another",
  "info.open",
  "reminder.download",
  "settings.inspectors",
  "settings.reminder",
  "version.save",
  "file.load",
  "file.replace",
  "version.restore",
  "story.open-copy",
  "stories.rename",
  "stories.trash",
  "export.markdown",
  "text.replace",
  "stamp.use",
] as const;

export type Use = (typeof USES)[number];

/** The use of going to a view, by its id. A view that isn't in the list, such as a trial, has none. */
export function viewUse(id: string): Use | null {
  return USES.find((use) => use === `view.${id}`) ?? null;
}
