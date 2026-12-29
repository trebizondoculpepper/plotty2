import { expect, type Page } from "@playwright/test";

/** Opens the page in a browser that has no story, and goes on with a blank one. */
export async function openBlank(page: Page): Promise<void> {
  await page.goto("./");
  const screen = page.getByRole("dialog", { name: "New story" });
  await expect(screen).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(screen).toHaveCount(0);
}
