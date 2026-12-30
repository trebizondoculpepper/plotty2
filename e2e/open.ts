import { expect, type Page } from "@playwright/test";

/** Opens the page in a browser that has no story, and goes on with a blank one. */
export async function openBlank(page: Page): Promise<void> {
  await page.goto("./");
  const screen = page.getByRole("dialog", { name: "New story" });
  await expect(screen).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(screen).toHaveCount(0);
}

/**
 * For tests that measure or drag. The notice comes after the first save, which on a slow machine can
 * be in the middle of a drag, and moves everything down.
 */
export async function knowsAutosave(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem("plotty.device.autosave-told", "on"));
}

/** Closes the notice that copies are kept. Tips have buttons of the same name. */
export async function closeAutosaveNews(page: Page): Promise<void> {
  const news = page.getByRole("region", { name: "About autosave" });
  await news.getByRole("button", { name: "Got it" }).click();
}

/** Chooses something in the menu at the top. */
export async function chooseInMenu(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name, exact: true }).click();
}

/** Looks in the menu whether Undo or Redo can do something now, and closes it again. */
export async function expectCan(page: Page, name: "Undo" | "Redo", can: boolean): Promise<void> {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  const item = page.getByRole("menuitem", { name, exact: true });
  await expect(item).toBeEnabled({ enabled: can });
  await page.keyboard.press("Escape");
  await expect(item).toHaveCount(0);
}

/** Takes back all there is to take back. */
export async function undoAll(page: Page): Promise<void> {
  const item = page.getByRole("menuitem", { name: "Undo", exact: true });
  for (;;) {
    // Each step comes after the one before it.
    /* oxlint-disable no-await-in-loop */
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    if (await item.isDisabled()) break;
    await item.click();
    /* oxlint-enable no-await-in-loop */
  }
  await page.keyboard.press("Escape");
  await expect(item).toHaveCount(0);
}
