import { message } from "./byName.ts";
import { expect, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { lastMoment } from "../src/storage/copies.ts";
import { writeStory } from "../src/storage/writeStory.ts";

/** Opens the page in a browser that has no story, and goes on with a blank one. */
export async function openBlank(page: Page): Promise<void> {
  await page.goto("./");
  const screen = page.getByRole("dialog", { name: "New story" });
  await expect(screen).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(screen).toHaveCount(0);
}

/**
 * Opens the page with a story that the browser has kept, as after closing it. That is much quicker
 * than the menu and a file, which `files.spec.ts` tests. The app itself takes the story in, from
 * where it leaves one when a page closes. The author knows about autosave.
 */
export async function openKept(page: Page, story: Story | string): Promise<void> {
  const isText = typeof story === "string";
  const file = isText ? story : writeStory(story);
  const title = isText ? "" : story.title;
  const copy = { id: "kept", title, savedAt: Date.now(), writer: "before", mark: "before-1", file };
  await knowsAutosave(page);
  await page.addInitScript(
    ([name, words]) => {
      // Only when it opens, and not when a test reloads it.
      if (sessionStorage.getItem("test.kept") !== null) return;
      sessionStorage.setItem("test.kept", "yes");
      localStorage.setItem(name, words);
    },
    lastMoment({ ...copy, inFile: "a.story.ts" }, null),
  );
  await page.goto("./");
}

/**
 * Loads a story through the menu, for tests that say whether it is as in the last file. It has
 * another title there, so that it can be seen to have come from the file. After `openBlank` it can
 * have its own.
 */
export async function loadFile(
  page: Page,
  story: Story,
  title = `${story.title} from a file`,
): Promise<void> {
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Upload story");
  const buffer = Buffer.from(writeStory({ ...story, title }));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle(`Plotty: ${title}`);
}

/**
 * For tests that measure or drag. The notice comes after the first save, which on a slow machine can
 * be in the middle of a drag, and moves everything down.
 */
export async function knowsAutosave(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem("plotty.device.autosave-told", "on"));
}

/** Closes the notice that copies are kept. */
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

/** Closes the notice that a file was added, which the page otherwise keeps room for. */
export async function closeUploaded(page: Page): Promise<void> {
  const notice = message(page, "is open.");
  await notice.getByRole("button", { name: /^Close message/ }).press("Enter");
  await expect(notice).toHaveCount(0);
}
