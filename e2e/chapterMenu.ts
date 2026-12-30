import type { Page } from "@playwright/test";

/** Opens the menu of a chapter with its button, in Scenes. In a play it is the menu of an act. */
export async function openChapterMenu(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: `Menu of ${name}`, exact: true }).click();
}

/** Chooses something in the menu of a chapter, wherever its button shows. */
export async function chooseForChapter(page: Page, name: string, item: string): Promise<void> {
  await openChapterMenu(page, name);
  await page.getByRole("menuitem", { name: item, exact: true }).click();
}

/** The same from a view that shows no menu for chapters. It goes to Scenes and back. */
export async function chooseFromElsewhere(page: Page, name: string, item: string): Promise<void> {
  const tabs = page.getByRole("tablist", { name: "Views" });
  const view = await tabs.getByRole("tab", { selected: true }).innerText();
  await tabs.getByRole("tab", { name: "Scenes", exact: true }).click();
  await chooseForChapter(page, name, item);
  await tabs.getByRole("tab", { name: view, exact: true }).click();
}
