import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseChapters } from "./chapterBar.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const tools = (page: Page) => page.getByRole("toolbar", { name: "Add a scene" });
const add = (page: Page, one = "chapter") =>
  tools(page).getByRole("button", { name: `Add an unplaced ${one}`, exact: true });
const outside = (page: Page, many = "chapters") =>
  page.getByRole("toolbar", { name: `Unplaced ${many}` });
const band = (page: Page, name: string) =>
  outside(page).getByRole("button", { name: `Unplaced: ${name}`, exact: true });
const inBook = (page: Page) => page.getByRole("toolbar", { name: "Chapters", exact: true });
const inspector = (page: Page, one = "Chapter") =>
  page.getByRole("region", { name: `${one} Inspector` });
const title = (page: Page, one = "Chapter") =>
  inspector(page, one).getByRole("textbox", { name: "Title" });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveCount(1);

async function openWheel(page: Page, story: Story = example()) {
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Wheel" }).click();
}

/** The example, with one scene in the unplaced Cut, and two that are in no chapter. */
function withCut(): Story {
  const plain = example();
  return {
    ...plain,
    unplacedChapters: [{ id: "ccut", title: "Cut", color: null, notes: "" }],
    scenes: [
      ...plain.scenes,
      { ...plain.scenes[0], id: "spumpkin", title: "Pumpkin", chapter: "ccut" },
    ],
  };
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1000, height: 1400 } });

  test("an unplaced chapter is made on an empty ring, named, filled and moved into the book, with keys", async ({
    page,
  }) => {
    const story = example();
    await page.clock.install();
    await openWheel(page, { ...story, scenes: story.scenes.filter((one) => one.chapter !== null) });
    await expect(outside(page)).toHaveCount(0);
    await add(page).focus();
    await page.keyboard.press("Enter");
    await said(page, "New chapter added: unplaced chapter 1 of 1.");
    await expect(title(page)).toBeFocused();
    await expect(inspector(page).getByRole("heading").first()).toContainText("Unplaced chapter 1");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Cut");
    await page.keyboard.press("Enter");
    await expect(band(page, "Cut, 0 scenes")).toBeFocused();
    await expectAccessible(page);

    // Its first scene comes from the menu.
    await page.keyboard.press("Shift+F10");
    await page.keyboard.type("Add");
    await page.keyboard.press("Enter");
    const scene = page.getByRole("region", { name: "Scene Inspector" });
    await expect(scene.getByRole("textbox", { name: "Title" })).toBeFocused();
    await expect(scene.getByRole("combobox", { name: "Chapter", exact: true })).toHaveValue(/.+/);
    await page.keyboard.press("Escape");
    // It is the only group now, so its band is hidden.
    await expect(outside(page)).toHaveCount(0);
    await expect(page.getByRole("option", { name: "New Card" })).toHaveAccessibleDescription(
      /1 of 1 in the unplaced Cut/,
    );

    // Another one makes both show.
    await add(page).focus();
    await page.keyboard.press("Enter");
    await expect(title(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(outside(page).getByRole("button")).toHaveCount(2);
    await page.keyboard.press("ArrowLeft");
    await expect(band(page, "Cut, 1 scene")).toBeFocused();

    await page.keyboard.press("Shift+F10");
    await page.keyboard.type("Move t");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Move “Cut”" });
    await dialog.getByRole("combobox", { name: "Where" }).selectOption("In the book");
    await dialog.getByRole("combobox", { name: "Position" }).selectOption("After 1. Arrival");
    await expectAccessible(page);
    // What happens within a moment is one step.
    await page.clock.runFor(1000);
    await dialog.getByRole("button", { name: "Move", exact: true }).press("Enter");
    await said(page, "Cut moved: chapter 2 of 4.");
    await expect(inBook(page).getByRole("button", { name: "Cut, 1 scene" })).toBeFocused();
    await expect(inBook(page).getByRole("button")).toHaveCount(4);

    await chooseInMenu(page, "Undo");
    await expect(inBook(page).getByRole("button")).toHaveCount(3);
    await expect(band(page, "Cut, 1 scene")).toHaveCount(1);
  });

  test("a chapter that moves into the book shows there and keeps the focus, also when only some chapters show", async ({
    page,
  }) => {
    await openWheel(page, withCut());
    await chooseChapters(page, "Arrival");
    await band(page, "Cut, 1 scene").focus();
    await page.keyboard.press("Shift+F10");
    await item(page, "Move to…").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Where" }).selectOption({ label: "In the book" });
    await dialog.getByRole("button", { name: "Move", exact: true }).click();
    await expect(inBook(page).getByRole("button", { name: /^Cut, 1 scene/ })).toBeFocused();
    await expect(page.getByRole("option", { name: "Pumpkin", exact: true })).toBeVisible();
    // The others are still left out.
    await expect(page.getByRole("option", { name: "Rose", exact: true })).toHaveCount(0);
  });

  test("a scene from the menu of a chapter is the one that is selected then", async ({ page }) => {
    await openWheel(page, withCut());
    await page.getByRole("option", { name: "Ash", exact: true }).click();
    await band(page, "Cut, 1 scene").focus();
    await page.keyboard.press("Shift+F10");
    await item(page, "Add scene").click();
    const scene = page.getByRole("region", { name: "Scene Inspector" });
    await expect(scene.getByRole("textbox", { name: "Title" })).toBeFocused();
    const scenes = page.getByRole("listbox", { name: "Scenes" });
    const chosen = scenes.getByRole("option", { selected: true });
    await expect(chosen).toHaveCount(1);
    await expect(chosen).toHaveAccessibleName("New Card");
  });

  test("Undo takes a new one away, and a kept one comes back from the browser", async ({
    page,
  }) => {
    await openWheel(page);
    await add(page).click();
    await expect(title(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(band(page, "New chapter, 0 scenes")).toBeVisible();
    await chooseInMenu(page, "Undo");
    await expect(outside(page)).toHaveCount(0);
    await chooseInMenu(page, "Redo");
    await expect(band(page, "New chapter, 0 scenes")).toBeVisible();
    await expectAutosaved(page);
    await page.reload();
    await expect(band(page, "New chapter, 0 scenes")).toBeVisible();
  });

  test("the menu of the ring adds one too, and in a play it is an act", async ({ page }) => {
    await openWheel(page, { ...example(), kind: "play" });
    await expect(add(page, "act")).toBeVisible();
    const wheel = await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox();
    if (!wheel) throw new Error("There is no wheel");
    // Halfway down on the left, where nothing waits.
    const radius = (500 / SIZE) * wheel.width;
    await page.mouse.click(wheel.x + wheel.width / 2 - radius, wheel.y + wheel.height / 2, {
      button: "right",
    });
    await item(page, "Add unplaced act").click();
    await said(page, "New act added: unplaced act 1 of 1.");
    await expect(title(page, "Act")).toBeFocused();
    await expect(outside(page, "acts").getByRole("button")).toHaveCount(1);
  });

  test("a scene is dropped into an unplaced chapter that has none", async ({ page }) => {
    await page.clock.install();
    await openWheel(page);
    await add(page).click();
    await expect(title(page)).toBeFocused();
    await page.keyboard.press("Escape");
    // What happens within a moment is one step.
    await page.clock.runFor(1000);
    const slot = await band(page, "New chapter, 0 scenes").boundingBox();
    const ash = page.getByRole("option", { name: "Ash", exact: true });
    await ash.click();
    const grip = page.locator("[data-part='grip'][data-shown='true']");
    const from = await grip.first().boundingBox();
    if (!slot || !from) throw new Error("Nothing to drag");
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(400, 500, { steps: 5 });
    await page.mouse.move(slot.x + slot.width / 2, slot.y + slot.height / 2, { steps: 8 });
    await page.mouse.up();
    await said(page, "Ash moved: 1 of 1 in the unplaced New chapter.");
    await expect(band(page, "New chapter, 1 scene")).toBeVisible();
    await chooseInMenu(page, "Undo");
    await expect(band(page, "New chapter, 0 scenes")).toBeVisible();
  });

  test("bands show in each ring only when there is more than one group in it", async ({ page }) => {
    const story = withCut();
    await openWheel(page, {
      ...story,
      chapters: story.chapters.slice(0, 1),
      scenes: story.scenes.filter(
        ({ chapter }) => chapter === null || chapter === "ccut" || chapter === story.chapters[0].id,
      ),
    });
    await expect(inBook(page)).toHaveCount(0);
    await expect(band(page, "Cut, 1 scene")).toBeVisible();
    await expect(page.locator("[data-band] text", { hasText: "Unplaced" })).toHaveCount(1);
    await expectAccessible(page);

    // The only unplaced one can be deleted, and the last of the book can't.
    await band(page, "Cut, 1 scene").click({ button: "right" });
    await item(page, "Delete…").click();
    const dialog = page.getByRole("dialog", { name: "Delete “Cut”?" });
    await dialog.getByRole("textbox").fill("Cut");
    await dialog.getByRole("button", { name: "Delete chapter" }).click();
    await expect(outside(page)).toHaveCount(0);
    await expect(page.locator("[data-band]")).toHaveCount(0);
    await expect(page.locator("body")).not.toBeFocused();
    await chooseInMenu(page, "Undo");
    await expect(band(page, "Cut, 1 scene")).toBeVisible();
  });
});

test("the bands and the buttons can be read in every skin", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  const story = withCut();
  const [cut] = story.unplacedChapters;
  await openWheel(page, {
    ...story,
    unplacedChapters: [cut, { ...cut, id: "clater", title: "Later" }],
  });
  for (const skin of SKIN_NAMES) {
    await test.step(skin, async () => {
      await choose(page, skin);
      await expect(band(page, "Later, 0 scenes")).toBeVisible();
      await expectAccessible(page);
    });
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 1000 }, hasTouch: true, isMobile: true });

  test("a finger adds an unplaced chapter and moves it into the book", async ({ page }) => {
    await openWheel(page);
    // The wheel is measured a moment after it is drawn.
    const width = async () => (await add(page).locator("rect").boundingBox())?.width;
    await expect.poll(width).toBeGreaterThanOrEqual(24);
    await add(page).tap();
    await expect(title(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expectAccessible(page);
    await band(page, "New chapter, 0 scenes").click({ button: "right", force: true });
    await item(page, "Move to…").tap();
    const dialog = page.getByRole("dialog", { name: "Move “New chapter”" });
    await dialog.getByRole("combobox", { name: "Where" }).selectOption("In the book");
    await expectAccessible(page);
    await dialog.getByRole("button", { name: "Move", exact: true }).tap();
    await said(page, "New chapter moved: chapter 4 of 4.");
    await expect(outside(page)).toHaveCount(0);
  });
});
