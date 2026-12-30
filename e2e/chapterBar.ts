import { expect, type Page } from "@playwright/test";

type Many = "Chapters" | "Acts";

/** The list of chapters above every view, with the buttons beside it. */
export const chapterBar = (page: Page, many: Many = "Chapters") =>
  page.getByRole("region", { name: many, exact: true });

/** The button that says which chapters show, and opens the list. */
export const chapterChooser = (page: Page, many: Many = "Chapters") =>
  chapterBar(page, many).getByRole("button", { name: `${many}: ` });

/** The open list. */
export const chapterList = (page: Page, many: Many = "Chapters") =>
  page.getByRole("dialog", { name: `Choose ${many.toLowerCase()}`, exact: true });

/** The checkbox of a chapter in the open list. */
export const chapterBox = (page: Page, name: string, many: Many = "Chapters") =>
  chapterList(page, many).getByRole("checkbox", { name, exact: true });

/** Shows these chapters and no others. Without any, all of them. */
export const chooseChapters = (page: Page, ...names: readonly string[]) =>
  chooseIn(page, "Chapters", names);

/** The same in a play. */
export const chooseActs = (page: Page, ...names: readonly string[]) =>
  chooseIn(page, "Acts", names);

async function chooseIn(page: Page, many: Many, names: readonly string[]): Promise<void> {
  await chapterChooser(page, many).click();
  await chapterBox(page, `All ${many.toLowerCase()}`, many).check();
  for (const name of names) {
    // Each one adds to those before it.
    // oxlint-disable-next-line no-await-in-loop
    await chapterBox(page, name, many).check();
  }
  await closeChapterList(page, many);
}

export async function closeChapterList(page: Page, many: Many = "Chapters"): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(chapterList(page, many)).toHaveCount(0);
  await expect(chapterChooser(page, many)).toBeFocused();
}
