/*
 * Until each note in the Jotter was an idea, a scene, a chapter and the book had one page of notes
 * each. Files, copies and kept steps of Undo from then still have them. They are turned into ideas
 * here, whenever one of those is read, and nothing is written in the old way any more.
 */
import { toPlainText } from "../model/richText.ts";
import { WHOLE_BOOK, type Belonging, type Idea, type RichText } from "../model/story.ts";

/** What was written on one page, and what it was about. */
export interface OldPage {
  readonly link: Belonging;
  readonly notes: RichText;
}

/**
 * One idea for each page with words, linked to what the page was about. Its id says which page that
 * was, so the same page gives the same idea each time. `taken` has the ids in the story. An older
 * version of the app can have begun a new page after the first became an idea, and then both stay.
 */
export function ideasOfPages(pages: readonly OldPage[], taken: Iterable<string>): readonly Idea[] {
  const ids = new Set(taken);
  return pages.flatMap(({ link, notes }) => {
    if (toPlainText(notes).trim() === "") return [];
    const first = `${link.id === WHOLE_BOOK.id ? "book" : link.id}_jotter`;
    let id = first;
    for (let n = 2; ids.has(id); n++) id = `${first}${n}`;
    ids.add(id);
    return {
      id,
      text: notes,
      type: "event",
      x: null,
      y: null,
      where: "board",
      reason: "",
      color: null,
      tags: [],
      became: [],
      belongsTo: [link],
      drawing: "",
      passages: [],
    } satisfies Idea;
  });
}
