import { expect, type Page } from "@playwright/test";

/** Opens the page in a browser that has no story, and goes on with a blank one. */
export async function openBlank(page: Page): Promise<void> {
  await page.goto("./");
  const screen = page.getByRole("dialog", { name: "New story" });
  await expect(screen).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(screen).toHaveCount(0);
}

/** Closes the notice that copies are kept. Tips have buttons of the same name. */
export async function closeAutosaveNews(page: Page): Promise<void> {
  const news = page.getByRole("region", { name: "About autosave" });
  await news.getByRole("button", { name: "Got it" }).click();
}
