import { expect, type Page } from "@playwright/test";

/** The tab that says in every view whether there is something to know about autosave. */
export const storyTab = (page: Page) => page.getByRole("tab", { name: "Setup", exact: true });

/** The part of Story that says how the copy is doing. */
export const autosave = (page: Page) =>
  page.getByRole("tabpanel").getByRole("region", { name: "Autosave", exact: true });

/** The part of System settings where it is chosen where copies are kept. */
export const autosaveChoice = (page: Page) =>
  page.getByRole("dialog", { name: "System settings" }).getByRole("region", { name: "Autosave" });

/** Waits until every change is in the browser. The tab of Story then has nothing to say. */
export async function expectAutosaved(page: Page): Promise<void> {
  await expect(storyTab(page)).toHaveAccessibleDescription("");
}

export async function choosePlace(page: Page, place: string): Promise<void> {
  await storyTab(page).click();
  await autosave(page).getByRole("button", { name: "Autosave settings…" }).click();
  await autosaveChoice(page).getByRole("radio", { name: place }).check();
  await page.keyboard.press("Escape");
}
