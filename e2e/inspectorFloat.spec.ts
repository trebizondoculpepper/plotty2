import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseIn, expectOptions, inspectorNamed, inspectorTab, optionsOf } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const ash = (page: Page) => inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
const snow = (page: Page) => inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 2 — Snow");
const chapter = (page: Page) => inspectorNamed(page, /^Chapter Inspector/);
const caption = (inspector: Locator) => inspector.getByRole("heading", { level: 2 });
const titleIn = (inspector: Locator) =>
  inspector.getByRole("textbox", { name: "Title", exact: true });
const ofSnow = "Scene Inspector: Chapter 1, Scene 2 — Snow";

async function openScene(page: Page, name: string) {
  await page.getByRole("row", { name, exact: true }).focus();
  await page.keyboard.press("Enter");
}

async function openChapter(page: Page, name: string) {
  await button(page, `Menu of ${name}`).press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector" }).press("Enter");
}

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("It doesn’t show");
  return found;
}

/** Whether a point of one window is really that window's, and not under another. */
const isOnTop = (inspector: Locator) =>
  inspector.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(x + 60, y + 60));
  });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, example());
});

test("one floats and docks at either side with keys, with all it has", async ({ page }) => {
  const main = page.getByRole("main");
  const free = (await box(main)).width;
  await openChapter(page, "Storm");
  const title = titleIn(chapter(page));
  await title.fill("Not saved yet");
  // Nothing lies over the buttons at its end.
  const link = await box(page.getByRole("link", { name: /Source code/ }));
  expect(link.x + link.width).toBeLessThanOrEqual((await box(chapter(page))).x);
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Float over the page");
  // The page has its width back, and the focus is on what takes it back.
  await expect(optionsOf(page, "Chapter Inspector")).toBeFocused();
  await expectSaid(page, "Chapter Inspector floats now.");
  expect((await box(main)).width).toBe(free);
  await expect(title).toHaveValue("Not saved yet");
  await expectAccessible(page);

  const before = await box(chapter(page));
  await caption(chapter(page)).getByRole("button").press("ArrowLeft");
  await button(page, "Size of Chapter Inspector").press("ArrowDown");
  const after = await box(chapter(page));
  expect([after.x, after.height]).toEqual([before.x - 20, before.height + 20]);

  await chooseIn(optionsOf(page, "Chapter Inspector"), "Dock at the left");
  await expect(optionsOf(page, "Chapter Inspector")).toBeFocused();
  await expectSaid(page, "Chapter Inspector is at the left now.");
  expect((await box(chapter(page))).x).toBe(0);
  await expect(title).toHaveValue("Not saved yet");
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Float over the page");
  // It is where it was before.
  expect((await box(chapter(page))).x).toBe(after.x);
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Dock at the right");
  await expect(optionsOf(page, "Chapter Inspector")).toBeFocused();
  expect((await box(chapter(page))).x).toBeGreaterThan(900);
  await expect(title).toHaveValue("Not saved yet");
  // None of it was a change to the story.
  await expect(page.getByRole("heading", { name: "Storm" }).first()).toBeVisible();
});

test("dragging the title takes it out, and a small slip doesn’t", async ({ page }) => {
  await openScene(page, "Ash");
  const { x, y } = await box(caption(ash(page)));
  await page.mouse.move(x + 60, y + 10);
  await page.mouse.down();
  await page.mouse.move(x + 64, y + 12);
  await expect(ash(page)).toHaveAttribute("data-dock", "right");
  await page.mouse.move(x - 200, y + 100, { steps: 5 });
  await page.mouse.move(x - 400, y + 150, { steps: 5 });
  await expect(ash(page)).not.toHaveAttribute("data-dock");
  // It goes on with the pointer, which is still on its title.
  const bar = await box(caption(ash(page)));
  expect(bar.x).toBeLessThan(x - 400);
  expect(bar.x + bar.width).toBeGreaterThan(x - 400);
  expect(bar.y).toBeLessThanOrEqual(y + 150);
  expect(bar.y + bar.height).toBeGreaterThanOrEqual(y + 150);
  await page.mouse.up();
  const there = await box(ash(page));
  await page.mouse.move(100, 700);
  expect(await box(ash(page))).toEqual(there);
});

test("several float beside a dock and the page, and the one used last is on top", async ({
  page,
}) => {
  await openChapter(page, "Storm");
  await openScene(page, "Ash");
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  await openScene(page, "Snow");
  await chooseIn(optionsOf(page, ofSnow), "Float over the page", "click");
  await expect(page.locator("[data-inspector]:visible")).toHaveCount(3);
  await expectAccessible(page);

  // One over the other.
  const target = await box(ash(page));
  const bar = await box(caption(snow(page)));
  const at = { x: bar.x + 40, y: bar.y + 10 };
  const by = await box(snow(page));
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + target.x - by.x + 30, at.y + target.y - by.y + 30, { steps: 6 });
  await page.mouse.up();
  await titleIn(chapter(page)).click();
  // Nobody has the focus among those that float, and still the last one used is on top.
  expect(await isOnTop(snow(page))).toBe(true);
  await titleIn(ash(page)).focus();
  expect(await isOnTop(ash(page))).toBe(true);
  await titleIn(chapter(page)).click();
  expect(await isOnTop(ash(page))).toBe(true);

  await titleIn(ash(page)).fill("Cinders");
  await expect(titleIn(snow(page))).toHaveValue("Snow");
  // The page behind can be used, and Undo is about the story alone.
  await page.getByRole("row", { name: "Rose", exact: true }).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(titleIn(ash(page))).toHaveValue("Ash");
  await expect(ash(page)).not.toHaveAttribute("data-dock");
});

test("one that floats doesn’t hide the focus in a dock", async ({ page }) => {
  await openChapter(page, "Storm");
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await chooseIn(optionsOf(page, ofSnow), "Float over the page", "click");
  // Over the dock, with its tabs.
  const bar = await box(caption(snow(page)));
  const own = await box(snow(page));
  const dock = await box(ash(page));
  const at = { x: bar.x + 40, y: bar.y + 10 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + dock.x - own.x, at.y + dock.y - 40 - own.y, { steps: 6 });
  await page.mouse.up();
  const isSeen = () =>
    page.evaluate(() => {
      const focused = document.activeElement;
      const { x, y, width, height } = focused?.getBoundingClientRect() ?? new DOMRect();
      return focused?.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  const tab = inspectorTab(page, "right", "Ash");
  await tab.focus();
  expect(await isSeen()).toBe(true);
  await titleIn(ash(page)).focus();
  expect(await isSeen()).toBe(true);
  await caption(snow(page)).getByRole("button").focus();
  expect(await isSeen()).toBe(true);
});

test("they stay within reach when the window shrinks, and only those that floated go on", async ({
  page,
}) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await chooseIn(optionsOf(page, ofSnow), "Float over the page", "click");
  const title = caption(snow(page)).getByRole("button");
  for (let i = 0; i < 40; i++) {
    // oxlint-disable-next-line no-await-in-loop -- one step after the other
    await title.press("ArrowRight");
  }
  await page.setViewportSize({ width: 800, height: 500 });
  await expect.poll(async () => (await box(snow(page))).x).toBeLessThanOrEqual(800 - 80);
  const near = await box(snow(page));
  expect(near.y).toBeLessThanOrEqual(500 - 40);
  // Without room at the sides all are in the one dock below the page.
  await page.setViewportSize({ width: 600, height: 500 });
  // The window has its new size before the page has answered to it.
  await expect.poll(() => box(snow(page))).toMatchObject({ x: 0, width: 600 });
  await expect(ash(page)).toHaveCount(0);
  await expectOptions(optionsOf(snow(page)), [
    "Collapse",
    "Open another Inspector",
    "Keep across tabs",
    "Follow selection",
  ]);
  await page.setViewportSize({ width: 1400, height: 900 });
  await expect(ash(page)).toHaveAttribute("data-dock", "right");
  await expect(snow(page)).not.toHaveAttribute("data-dock");
});

test("one that floats can be read in every skin", async ({ page }) => {
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  await chooseIn(optionsOf(page, ofSnow), "Float over the page", "click");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await expectAccessible(page);
    });
  }
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the buttons float and dock it", async ({ page }) => {
    await openScene(page, "Ash");
    await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "tap");
    await chooseIn(optionsOf(page, "Scene Inspector"), "Dock at the left", "tap");
    expect((await box(ash(page))).x).toBe(0);
    await expect(ash(page)).toHaveAttribute("data-dock", "left");
  });
});
