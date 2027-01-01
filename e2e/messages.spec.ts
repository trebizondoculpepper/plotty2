import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, message } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { rename } from "./storyTitle.ts";

const all = (page: Page) => page.getByRole("region", { name: "Messages" }).locator("[data-kind]");
const error = (page: Page) => message(page, "The download couldn’t start");

/** From now on, or no longer, the browser refuses to make a file. */
const refuse = (page: Page, isRefusing: boolean) =>
  page.evaluate((refusing) => {
    const real = URL.createObjectURL.bind(URL);
    if (!refusing) return Reflect.deleteProperty(URL, "createObjectURL");
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => {
        if (refusing) throw new Error("Full");
        return real(new Blob());
      },
    });
    return true;
  }, isRefusing);

/** Gives the page a real way to make files again, which `refuse` hides. */
async function open(page: Page) {
  await page.clock.install();
  await page.addInitScript(() => {
    const real = URL.createObjectURL.bind(URL);
    Object.defineProperty(Object.getPrototypeOf(URL), "createObjectURL", { value: real });
    Reflect.deleteProperty(URL, "createObjectURL");
  });
  await openScenes(page, example());
  await rename(page, "Ball");
}

async function loadWrong(page: Page, begin: () => Promise<void>) {
  const chooser = page.waitForEvent("filechooser");
  await begin();
  const buffer = Buffer.from("Milk");
  await (await chooser).setFiles({ name: "a.txt", mimeType: "text/plain", buffer });
}

test("a notice is said, takes no focus and goes by itself", async ({ page }) => {
  await open(page);
  await chooseInMenu(page, "Download story");
  const saved = message(page, "Ball.story.ts was handed to the browser to download.");
  await expect(saved).toBeVisible();
  await expectSaid(page, "Ball.story.ts was handed");
  await expect(button(page, "Menu")).toBeFocused();
  await expectAccessible(page);

  // Time stands still under the pointer, and begins again after it.
  await page.clock.runFor(7000);
  await saved.hover();
  await page.clock.runFor(20_000);
  await expect(saved).toBeVisible();
  await page.mouse.move(5, 300);
  await page.clock.runFor(7900);
  await expect(saved).toBeVisible();
  await page.clock.runFor(200);
  await expect(saved).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();
});

test("an error waits, comes once, and goes when the same thing works", async ({ page }) => {
  await open(page);
  await refuse(page, true);
  await chooseInMenu(page, "Download story");
  await chooseInMenu(page, "Download story");
  await expect(error(page)).toHaveCount(1);
  await page.clock.runFor(60_000);
  await expect(error(page)).toBeVisible();

  const again = error(page).getByRole("button", { name: "Try again" });
  await again.focus();
  await page.keyboard.press("Enter");
  await expect(error(page)).toBeVisible();
  await expect(again).toBeFocused();
  await refuse(page, false);
  const download = page.waitForEvent("download");
  await page.keyboard.press("Enter");
  await download;
  await expect(error(page)).toHaveCount(0);
  // What came instead has the focus, so it stays while the author is on it.
  await expect(button(page, "Close message")).toBeFocused();
  await page.clock.runFor(20_000);
  await page.keyboard.press("Enter");
  await expect(all(page)).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();
});

test("errors come before notices, and their buttons say which is which", async ({ page }) => {
  await open(page);
  await chooseInMenu(page, "Export Markdown");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Export/ })
    .click();
  await expect(all(page)).toHaveCount(1);
  await loadWrong(page, () => chooseInMenu(page, "Upload story"));
  await expect(all(page)).toHaveText([/^The file wasn’t opened\./, /^Exported/]);
  await refuse(page, true);
  await chooseInMenu(page, "Download story");
  await expect(all(page)).toHaveText([/^The file wasn’t opened/, /^The download couldn’t start/]);
  await expectAccessible(page);
  await button(page, "OK: The file wasn’t opened.").press("Enter");
  await expect(all(page)).toHaveText([/^The download couldn’t start/, /^Exported/]);
  await expect(button(page, "Try again: The download couldn’t start.")).toBeFocused();
});

test("what Undo makes untrue goes with it", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Tags" }).click();
  await button(page, "+ New tag").click();
  await page.keyboard.type("Mara");
  await page.keyboard.press("Enter");
  await page.clock.runFor(1000);
  await page.locator("button[data-tag]", { hasText: "Mara" }).dblclick();
  await button(page, "Delete the tag Mara").press("Enter");
  await page.keyboard.press("Enter");
  await expect(message(page, "Mara")).toContainText("Undo brings it back.");
  await chooseInMenu(page, "Undo");
  await expect(all(page)).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();

  // With the keys, while the message has the focus.
  await chooseInMenu(page, "Redo");
  await page.locator("button[data-tag]", { hasText: "Mara" }).waitFor({ state: "detached" });
  await chooseInMenu(page, "Undo");
  await page.locator("button[data-tag]", { hasText: "Mara" }).dblclick();
  await button(page, "Delete the tag Mara").press("Enter");
  await page.keyboard.press("Enter");
  await message(page, "Mara").getByRole("button", { name: "Close message" }).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(all(page)).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Tags" })).toBeFocused();
});

test("an error inside a dialog can be used there, and is said once", async ({ page }) => {
  await open(page);
  await chooseInMenu(page, "New story");
  const dialog = page.getByRole("dialog", { name: "New story" });
  await loadWrong(page, () =>
    dialog.getByRole("button", { name: "Upload story", exact: true }).click(),
  );
  const wrong = dialog.locator("[data-kind]").filter({ hasText: "The file wasn’t opened" });
  await expect(wrong.getByRole("alert")).toHaveCount(1);
  await expect(wrong).toBeInViewport({ ratio: 1 });
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
  await expect(message(page, "The file wasn’t opened").getByRole("alert")).toHaveCount(0);

  // Another dialog has nothing to do with it.
  await chooseInMenu(page, "System settings");
  const settings = page.getByRole("dialog", { name: "System settings" });
  await expect(settings).toBeVisible();
  await expect(settings.locator("[data-kind]")).toHaveCount(0);
  await expect(message(page, "The file wasn’t opened")).toBeVisible();
});

test("messages fit in a narrow window and can be read in every skin", async ({ page }) => {
  await open(page);
  await loadWrong(page, () => chooseInMenu(page, "Upload story"));
  await refuse(page, true);
  await chooseInMenu(page, "Download story");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await choose(page, skin);
      await page.setViewportSize({ width: 320, height: 800 });
      await expect(all(page)).toHaveCount(2);
      await expectAccessible(page);
    });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  // What is at the end of the page can be scrolled out from under them.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const messages = await page.getByRole("region", { name: "Messages" }).boundingBox();
  const last = await page.getByRole("tabpanel").first().boundingBox();
  if (!messages || !last) throw new Error("Not on the page");
  expect(messages.height).toBeGreaterThan(200);
  expect(last.y + last.height).toBeLessThanOrEqual(messages.y);
});
