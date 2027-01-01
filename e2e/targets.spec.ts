import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const target = (within: Page | Locator) => within.getByRole("textbox", { name: /^Target/ });
const unit = (within: Page | Locator) =>
  within.getByRole("combobox", { name: /^Unit of the target/ });
const actInspector = (page: Page) => page.getByRole("region", { name: "Act Inspector" });
const sceneInspector = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });

/** Changes that are further apart than this are steps of their own. */
const pause = (page: Page) => page.waitForTimeout(800);

const play = (): Story => ({ ...example(), kind: "play" });

test("a play gets a target in minutes in Setup, by keys alone", async ({ page }) => {
  await openScenes(page, play());
  await view(page, "Setup").press("Enter");
  await expect(unit(page)).toHaveValue("minutes");
  await tabTo(page, target(page));
  await page.keyboard.type("90");
  await page.keyboard.press("Enter");
  await expect(target(page)).toHaveValue("90");
  await pause(page);

  // What can't be a target is refused, and the one from before stays.
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("0");
  await page.keyboard.press("Enter");
  const wrong = "Type a whole number of minutes, from 1 to 1,000,000.";
  await expectSaid(page, wrong);
  await expect(target(page)).toHaveAccessibleDescription(wrong);
  await expectAccessible(page);
  await page.keyboard.press("Tab");
  await expect(target(page)).toHaveValue("90");

  // Another unit keeps the number, in one step.
  await expect(unit(page)).toBeFocused();
  await page.keyboard.type("w");
  await expect(unit(page)).toHaveValue("words");
  await expect(target(page)).toHaveValue("90");
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "The target of the story changed.");
  await expect(unit(page)).toHaveValue("minutes");
  await expect(target(page)).toHaveValue("90");

  // Another kind of story converts nothing.
  await page.getByRole("radio", { name: "Novel, with chapters and scenes" }).check();
  await expect(unit(page)).toHaveValue("minutes");
  await target(page).fill("");
  await target(page).press("Tab");
  await expect(target(page)).toHaveValue("");
});

test("zero words can’t become zero minutes", async ({ page }) => {
  await openScenes(page, example());
  await view(page, "Setup").click();
  await expect(unit(page)).toHaveValue("words");
  await target(page).fill("0");
  await target(page).press("Tab");
  await unit(page).selectOption("minutes");
  await expect(unit(page)).toHaveValue("words");
  await expect(target(page)).toHaveValue("0");
  await expect(unit(page)).toHaveAccessibleDescription(
    "0 minutes can’t be a target. Type another number first, or leave the field empty.",
  );
  await expectAccessible(page);
  await target(page).fill("");
  await target(page).press("Tab");
  await unit(page).selectOption("minutes");
  await expect(unit(page)).toHaveValue("minutes");
  await expect(page.getByRole("alert").filter({ hasText: "0 minutes" })).toHaveCount(0);
});

test("two acts have 45 minutes each, which the Inspector keeps with “Save”", async ({ page }) => {
  await openScenes(page, play());
  await chooseForChapter(page, "Arrival", "Act Inspector");
  await expect(unit(actInspector(page))).toHaveValue("minutes");
  // Given up, it leaves nothing behind.
  await target(actInspector(page)).fill("30");
  await button(page, "Cancel").click();
  await expect(actInspector(page)).toHaveCount(0);
  await chooseForChapter(page, "Arrival", "Act Inspector");
  await expect(target(actInspector(page))).toHaveValue("");

  // A wrong one keeps the window open, so that the message can be read.
  await target(actInspector(page)).fill("many");
  await button(page, "Save").click();
  await expect(target(actInspector(page))).toBeFocused();
  await expect(actInspector(page).getByRole("alert").filter({ hasText: "minutes" })).toBeVisible();
  await expectAccessible(page);

  await target(actInspector(page)).fill("45");
  await target(actInspector(page)).press("Enter");
  await expect(actInspector(page)).toHaveCount(0);
  await chooseForChapter(page, "Home", "Act Inspector");
  await target(actInspector(page)).fill("45");
  await button(page, "Save").click();
  await expect(actInspector(page)).toHaveCount(0);
  await pause(page);

  const downloading = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const file = await readFile(await (await downloading).path(), "utf8");
  expect(file.match(/^ {2}minutes: 45,$/gm)).toHaveLength(2);

  await chooseForChapter(page, "Home", "Act Inspector");
  await expect(target(actInspector(page))).toHaveValue("45");
  // The title can change with it, as one step.
  await unit(actInspector(page)).selectOption("words");
  await actInspector(page).getByRole("textbox", { name: "Title" }).fill("At home");
  await button(page, "Save").click();
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "The title and target of “Home” changed.");
  await chooseForChapter(page, "Home", "Act Inspector");
  await expect(unit(actInspector(page))).toHaveValue("minutes");
});

for (const [how, letGo] of [
  ["Escape", (page: Page) => target(actInspector(page)).press("Escape")],
  ["another unit", (page: Page) => unit(actInspector(page)).selectOption("words")],
] as const) {
  test(`once ${how} took a refused target away, “Save” saves the rest at once`, async ({
    page,
  }) => {
    await openScenes(page, play());
    await chooseForChapter(page, "Arrival", "Act Inspector");
    await target(actInspector(page)).fill("abc");
    await target(actInspector(page)).press("Enter");
    await expect(target(actInspector(page))).toHaveAttribute("aria-invalid", "true");
    await letGo(page);
    await expect(target(actInspector(page))).toHaveAttribute("aria-invalid", "false");
    await actInspector(page).getByRole("textbox", { name: "Title" }).fill("The arrival");
    await button(page, "Save").click();
    await expect(actInspector(page)).toHaveCount(0);
    await expect(button(page, "Menu of The arrival")).toBeVisible();
  });
}

test("a scene keeps its words, also in a play and after a refresh", async ({ page }) => {
  const story = play();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) => (scene.title === "Ash" ? { ...scene, target: 0 } : scene)),
  });
  const open = (name: string) => page.getByRole("row", { name, exact: true }).dblclick();
  await open("Ash");
  await expect(target(sceneInspector(page))).toHaveValue("0");
  await expect(unit(sceneInspector(page))).toHaveValue("words");
  await target(sceneInspector(page)).fill("12");
  await target(sceneInspector(page)).press("Tab");
  await unit(sceneInspector(page)).selectOption("minutes");
  await expect(target(sceneInspector(page))).toHaveValue("12");
  await expectAutosaved(page);
  await page.reload();
  await open("Ash");
  await expect(target(sceneInspector(page))).toHaveValue("12");
  await expect(unit(sceneInspector(page))).toHaveValue("minutes");
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the number, its unit and a message fit", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page, play());
    await chooseForChapter(page, "Arrival", "Act Inspector");
    await target(actInspector(page)).tap();
    await page.keyboard.type("4.5");
    await page.keyboard.press("Enter");
    await expect(unit(actInspector(page))).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await button(page, "Cancel").tap();
    await view(page, "Setup").tap();
    await target(page).tap();
    await page.keyboard.type("4.5");
    await page.keyboard.press("Enter");
    await expectSaid(page, "Type a whole number of minutes");
    await expect(unit(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
