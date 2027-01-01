/**
 * Everything that a log can say. The words are fixed, so that nothing about a story gets into one.
 * A new line goes in here first, and never has a title, a name or a number of the story in it.
 */
export const NOTES = [
  "Autosave can’t keep a copy",
  "A story couldn’t be opened",
  "A story opened with mistakes",
  "A story couldn’t be saved to a file",
  "A version of a story couldn’t be saved",
] as const;

export type Note = (typeof NOTES)[number];
