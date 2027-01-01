import { expect, test } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chapterChooser, chooseChapters } from "./chapterBar.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { chooseInMenu, loadFile } from "./open.ts";
import { openScenes } from "./scenes.ts";
import { choose, colorful, settings, SKIN_NAMES, throughScreens, view } from "./skins.ts";
import { expectInFile } from "./storyTitle.ts";

/** Those that share the layout of Paper are compared in skins.spec.ts. */
const OTHERS = SKIN_NAMES.filter((name) => !["Paper", "Neon"].includes(name));

// The signs on the stamps count as words of the label for this rule.
const SIGNS = ["label-content-name-mismatch"];

for (const skin of OTHERS) {
  test(`every view can be read in ${skin}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1400, height: 950 });
    await openScenes(page, colorful());
    await choose(page, skin);
    await throughScreens(page, async (name) => {
      await page.mouse.move(0, 0);
      await expect(page.getByRole("tabpanel")).toBeVisible();
      await expectAccessible(page, SIGNS);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(1400);
    });
  });

  test(`the windows can be used in ${skin}, which is remembered and leaves the story alone`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1500, height: 950 });
    await openScenes(page, colorful());
    await loadFile(page, colorful());
    await choose(page, skin);
    await page.reload();
    await expectInFile(page, true);
    await chooseInMenu(page, "System settings");
    await expect(page.getByRole("radio", { name: skin, exact: true })).toBeChecked();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(settings(page)).toHaveCount(0);
    await page.locator('[data-scene="sash"]').click({ position: { x: 100, y: 4 } });
    for (const [name, opener] of [
      ["Stamps", "Stamps"],
      ["Jotter", "Jotter"],
      ["Scene Inspector", "Scene Inspector"],
    ]) {
      await button(page, opener).click();
      await expectAccessible(page);
      await button(page, `Close ${name}`).click();
    }
    await button(page, "Colour of the scene clicked last").click();
    await expect(page.getByRole("dialog", { name: "Colour of Ash" })).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await choose(page, "Paper");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(253, 253, 252)");
  });

  test(`a window of 320 pixels is enough in ${skin}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 320, height: 640 });
    await openScenes(page, colorful());
    await choose(page, skin);
    for (const name of [
      "Scenes",
      "Wheel",
      "Ideas",
      "Threads",
      "Encounters",
      "Intensity",
      "Text",
      "Tags",
    ]) {
      await view(page, name).click();
      await expectAccessible(page, SIGNS);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBe(320);
    }
    await view(page, "Scenes").click();
    await chooseChapters(page, "Arrival");
    await expectAccessible(page, SIGNS);
    await chapterChooser(page).click();
    await expectAccessible(page, SIGNS);
    await page.keyboard.press("Escape");
    await chooseForChapter(page, "Arrival", "Chapter Inspector");
    await expectAccessible(page, SIGNS);
  });
}
