import { expect, type Page } from "@playwright/test";

/** The tab that says in every view whether there is something to know about autosave. */
export const storyTab = (page: Page) => page.getByRole("tab", { name: "Story", exact: true });

/** The part of Story where autosave is chosen. */
export const autosave = (page: Page) => page.getByRole("region", { name: "Autosave", exact: true });

/** Waits until every change is in the browser. The tab of Story then has nothing to say. */
export async function expectAutosaved(page: Page): Promise<void> {
  await expect(storyTab(page)).toHaveAccessibleDescription("");
}

export async function choosePlace(page: Page, place: string): Promise<void> {
  await storyTab(page).click();
  await autosave(page).getByRole("radio", { name: place }).check();
}
