import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { autosaveChoice, choosePlace } from "./autosaved.ts";
import { expectSaid, message } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES, view } from "./skins.ts";

const reminder = (page: Page) => message(page, "You have made changes for ten minutes");
const text = (page: Page) => page.getByRole("textbox", { name: "Main text of Ash", exact: true });
const own = (page: Page) => autosaveChoice(page).getByRole("switch", { name: "Remind me to save" });

/** A story that nothing keeps, with the caret in a text. */
async function open(page: Page) {
  await page.clock.install();
  await openScenes(page, example());
  await choosePlace(page, "Off");
  await view(page, "Text").click();
  await text(page).click();
}

/** Writes a word twice a minute. */
async function write(page: Page, minutes: number) {
  for (let half = 0; half < minutes * 2; half++) {
    await page.keyboard.type("so ");
    await page.clock.runFor(30_000);
  }
}

test("it comes while the author writes, and downloading the story ends it", async ({ page }) => {
  await open(page);
  await write(page, 9.5);
  await expect(reminder(page)).toHaveCount(0);
  await write(page, 0.5);
  await expect(reminder(page)).toBeInViewport();
  await expect(reminder(page)).toContainText("They are only in this page");
  await expectSaid(page, "You have made changes for ten minutes");
  await expect(text(page)).toBeFocused();
  // It doesn't go by itself, nor with Undo.
  await page.clock.runFor(60_000);
  await chooseInMenu(page, "Undo");
  await expect(reminder(page)).toBeVisible();
  await expectAccessible(page);

  await text(page).focus();
  const download = page.waitForEvent("download");
  await reminder(page)
    .getByRole("button", { name: /^Download story/ })
    .press("Enter");
  await download;
  await expect(reminder(page)).toHaveCount(0);
  await expect(message(page, "was handed to the browser to download")).toBeVisible();
});

test("closed, it gives the focus back, and comes again only after a save", async ({ page }) => {
  await open(page);
  await write(page, 10);
  await reminder(page).getByRole("button", { name: "OK" }).focus();
  await page.keyboard.press("Enter");
  await expect(reminder(page)).toHaveCount(0);
  await expect(text(page)).toBeFocused();
  await write(page, 10);
  await expect(reminder(page)).toHaveCount(0);
  await chooseInMenu(page, "Download story");
  await text(page).click();
  await write(page, 10);
  await expect(reminder(page)).toBeVisible();
});

test("it waits for a dialog to close, and can be turned off for good", async ({ page }) => {
  await open(page);
  await write(page, 9.5);
  await page.keyboard.type("so ");
  await chooseInMenu(page, "System settings");
  await page.clock.runFor(30_000);
  await expect(reminder(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(reminder(page)).toBeVisible();

  await page.getByRole("combobox", { name: "Search" }).fill("remind me");
  await page.getByText("Remind me to save").first().click();
  await expect(own(page)).toBeFocused();
  await expect(own(page)).toBeChecked();
  await expectAccessible(page);
  await page.keyboard.press("Space");
  await expect(own(page)).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(reminder(page)).toHaveCount(0);
  await page.reload();
  await chooseInMenu(page, "System settings");
  await expect(own(page)).not.toBeChecked();
});

test("it fits a narrow window, in every skin", async ({ page }) => {
  await open(page);
  await write(page, 10);
  for (const skin of SKIN_NAMES) {
    await page.setViewportSize({ width: 1280, height: 720 });
    await choose(page, skin);
    await page.setViewportSize({ width: 320, height: 720 });
    await expect(reminder(page).getByRole("button", { name: "OK" })).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
  }
});
