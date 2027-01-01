import { expect, type Locator, type Page } from "@playwright/test";
import { addNoteOn } from "../src/model/ideas.ts";
import { WHOLE_BOOK, type Belonging, type Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";

export const jotter = (page: Page) => page.getByRole("region", { name: "Jotter", exact: true });

/** The notes in the Jotter, or in another place that lists them, which can be written in. */
export const notesIn = (area: Locator) => area.getByRole("textbox", { name: /^Note \d+ on / });

/** The field of a new note. */
export const newNote = (area: Locator) => area.getByRole("textbox", { name: /^New note on / });

/** Writes a new note and saves it. */
export async function addNote(area: Locator, words: string) {
  await area.getByRole("button", { name: /^Add note on / }).click();
  await expect(newNote(area)).toBeFocused();
  await area.page().keyboard.type(words);
  await area.getByRole("button", { name: "Save", exact: true }).click();
  await expect(newNote(area)).toHaveCount(0);
}

/** A story with a note on the book, or on some of its scenes and chapters, by their ids. */
export function withNotes(story: Story, notes: Readonly<Record<string, string>>): Story {
  return Object.entries(notes).reduce((now, [id, words]) => {
    const isScene = now.scenes.some((scene) => scene.id === id);
    const link: Belonging =
      id === "book" ? WHOLE_BOOK : { kind: isScene ? "scene" : "chapter", id };
    return done(addNoteOn(now, words, link)).story;
  }, story);
}
