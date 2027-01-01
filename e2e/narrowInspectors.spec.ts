import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import {
  chooseIn,
  expectOn,
  inspectorNamed,
  inspectorTab,
  keepAcross,
  optionsOf,
} from "./inspector.ts";
import { closeUploaded, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const tip = (page: Page) => page.locator("[data-tip]");
const ofAsh = "Scene Inspector: Chapter 1, Scene 1 — Ash";
const ash = (page: Page) => inspectorNamed(page, ofAsh);
const snow = (page: Page) => inspectorNamed(page, /^Scene Inspector: .*Snow$/);
const storm = (page: Page) => inspectorNamed(page, /^Chapter Inspector/);
const titleIn = (inspector: Locator) =>
  inspector.getByRole("textbox", { name: "Title", exact: true });
/** Afterwards the focus is on the button of the menu again. */
async function collapse(page: Page, how?: "click" | "tap") {
  await chooseIn(optionsOf(page), "Collapse", how);
  await expect(optionsOf(page)).toBeFocused();
}
const expand = (page: Page, how?: "click" | "tap") => chooseIn(optionsOf(page), "Expand", how);
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });

async function openScene(page: Page, name: string) {
  await row(page, name).focus();
  await page.keyboard.press("Enter");
}

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("It doesn’t show");
  return found;
}

const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

/** Every control in the title of an Inspector is in the window, and none covers another. */
async function expectTitleInReach(inspector: Locator) {
  const parts = inspector.locator("[data-part=caption]").getByRole("button");
  for (const part of await parts.all()) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(part).toBeInViewport({ ratio: 1 });
    // oxlint-disable-next-line no-await-in-loop
    const isOnTop = await part.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
    expect(isOnTop).toBe(true);
  }
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, example());
});

for (const [side, width] of [
  ["at a side", 1400],
  ["at the bottom", 320],
] as const) {
  test(`collapsed in a dock ${side}, one gives its room back and keeps all it has`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 640 });
    await openScene(page, "Ash");
    await chooseForChapter(page, "Storm", "Chapter Inspector");
    const title = titleIn(storm(page));
    await title.fill("Not saved yet");
    const before = await box(storm(page));
    await collapse(page);
    await expect(optionsOf(page)).toBeFocused();
    await expectSaid(page, "Chapter Inspector is collapsed.");
    await expect(title).toBeHidden();
    await expect(storm(page)).toContainText("and 1 more");
    const after = await box(storm(page));
    expect(after.width * after.height).toBeLessThan((before.width * before.height) / 5);
    expect(await pageWidth(page)).toBeLessThanOrEqual(width);
    await expectAccessible(page);
    await expectTitleInReach(storm(page));

    // The page has the key for itself, and it stays.
    await row(page, "Rose").focus();
    await page.keyboard.press("Escape");
    await expect(storm(page)).toBeVisible();

    await expand(page);
    await expect(optionsOf(page)).toBeFocused();
    await expect(title).toHaveValue("Not saved yet");
    expect(await box(storm(page))).toEqual(before);
    await expect(page.getByRole("tab", { name: "Ash" })).toBeVisible();
  });
}

test("one that floats collapses to its title, and its scene opens it again", async ({ page }) => {
  await openScene(page, "Ash");
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  await ash(page).getByRole("button", { name: "Notes", exact: true }).click();
  await collapse(page, "click");
  expect((await box(ash(page))).height).toBeLessThan(60);
  // It can still be moved out of the way.
  const { x } = await box(ash(page));
  await ash(page).getByRole("heading", { level: 2 }).getByRole("button").press("ArrowRight");
  expect((await box(ash(page))).x).toBe(x + 20);
  await openScene(page, "Ash");
  await expect(titleIn(ash(page))).toBeFocused();
  await expect(ash(page).getByRole("region", { name: "Notes" })).toBeVisible();
});

test("a collapsed one that follows goes on, and `Escape` in it closes it", async ({ page }) => {
  await row(page, "Ash").click();
  await button(page, "Scene Inspector").click();
  await collapse(page);
  await row(page, "Snow").click();
  await expect(snow(page)).toBeVisible();
  await expect(titleIn(snow(page))).toBeHidden();
  // The button above the view opens it.
  await button(page, "Scene Inspector").click();
  await expect(titleIn(snow(page))).toHaveValue("Snow");
  await collapse(page);
  // The focus is on "⋮" again, and its tip goes first.
  await expect(tip(page)).toHaveText("Inspector options");
  await page.keyboard.press("Escape");
  await expect(tip(page)).toHaveCount(0);
  await expect(snow(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(snow(page)).toHaveCount(0);
});

test("closing a collapsed one with changes opens it and asks", async ({ page }) => {
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await titleIn(storm(page)).fill("Not saved yet");
  for (const close of ["Escape", "Close", "asked before"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await test.step(close, async () => {
      if (close === "asked before") await page.keyboard.press("Escape");
      await collapse(page);
      if (close === "Close") await button(page, "Close Chapter Inspector").press("Enter");
      else {
        await expect(tip(page)).toBeVisible();
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
      }
      await expect(storm(page).getByRole("alert")).toHaveText("Some changes aren’t saved.");
      await expect(button(page, "Keep editing")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(titleIn(storm(page))).toHaveValue("Not saved yet");
    });
  }
});

test("turning a tablet keeps the draft, the focus and what is kept", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 768 });
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Move to the left", "click");
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Keep across tabs", "click");
  await openScene(page, "Ash");
  // It was opened before the other, and has the focus now.
  await titleIn(storm(page)).fill("Not saved yet");
  for (const [width, height] of [
    [768, 1024],
    [500, 900],
    [1100, 768],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.setViewportSize({ width, height });
    // oxlint-disable-next-line no-await-in-loop
    await expect(titleIn(storm(page))).toBeFocused();
    // oxlint-disable-next-line no-await-in-loop
    await expect(titleIn(storm(page))).toHaveValue("Not saved yet");
    // oxlint-disable-next-line no-await-in-loop
    await expectOn(optionsOf(page, "Chapter Inspector"), "Keep across tabs", true);
    // oxlint-disable-next-line no-await-in-loop
    await titleIn(storm(page)).focus();
    // oxlint-disable-next-line no-await-in-loop
    expect(await pageWidth(page)).toBeLessThanOrEqual(width);
  }
  // Each is on its side again.
  await expect(storm(page)).toHaveAttribute("data-dock", "left");
  await expect(ash(page)).toHaveAttribute("data-dock", "right");
});

test("the focus stays in one that goes from floating to the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await openScene(page, "Ash");
  for (const [i, wanted] of ["Scene Inspector", "Size of Scene Inspector"].entries()) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await test.step(wanted, async () => {
      if (i === 0)
        await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
      await expect(ash(page)).not.toHaveAttribute("data-dock");
      const one = ash(page).getByRole("button", { name: wanted });
      await (i === 0 ? ash(page).locator("h2 button") : one).focus();
      await page.setViewportSize({ width: 700, height: 900 });
      await expect(ash(page)).toHaveAttribute("data-dock", "bottom");
      await expect(optionsOf(page)).toBeFocused();
      await page.setViewportSize({ width: 900, height: 900 });
      await expect(ash(page)).not.toHaveAttribute("data-dock");
      await expect(optionsOf(page)).toBeFocused();
    });
  }
});

test("a long message above the dock can be read from its start", async ({ page }) => {
  const story = example();
  const title = "A very long title of a scene ".repeat(40).trim();
  await loadFile(page, {
    ...story,
    scenes: story.scenes.map((scene) => (scene.id === "ssnow" ? { ...scene, title } : scene)),
  });
  await closeUploaded(page);
  const long = page.getByRole("row", { name: /^A very long title/ });
  await expect(long).toBeVisible();
  await openScene(page, "Ash");
  await keepAcross(ash(page));
  await long.focus();
  await page.keyboard.press("Enter");
  const other = inspectorNamed(page, /^Scene Inspector: .*A very long title/);
  await other.getByRole("button", { name: "Delete this scene" }).click();
  await other.getByRole("button", { name: "Delete scene?" }).click();
  await page.setViewportSize({ width: 320, height: 640 });
  const message = page.locator("[data-messages] > *").filter({ hasText: "A very long title" });
  await expect(ash(page)).toHaveAttribute("data-dock", "bottom");
  const { y, height } = await box(message);
  // The top of the window is free for all of it, and its own words scroll.
  expect(y).toBeGreaterThanOrEqual(0);
  expect(y + height).toBeLessThanOrEqual((await box(ash(page))).y);
});

for (const [width, height] of [
  [320, 640],
  // A window of 1280 by 1024 pixels at 400%.
  [320, 256],
  [768, 1024],
  [1100, 600],
] as const) {
  test(`all can be reached at ${width} by ${height} pixels, with keys alone`, async ({ page }) => {
    await openScene(page, "Ash");
    await openScene(page, "Snow");
    await page.setViewportSize({ width, height });
    const side = width < 760 ? "bottom" : "right";
    await expect(snow(page)).toHaveAttribute("data-dock", side);
    await expectTitleInReach(snow(page));
    await expectAccessible(page);
    // The name of what it is about can be told.
    const heading = await box(snow(page).getByRole("heading", { level: 2 }));
    expect(heading.width).toBeGreaterThan(100);
    const tabs = page.getByRole("tablist", { name: new RegExp(`^Inspectors .*${side}$`) });
    await tabs.getByRole("tab", { selected: true }).press("ArrowLeft");
    await expect(titleIn(ash(page))).toBeVisible();
    await collapse(page);
    // What gets the focus on the page isn't under it.
    await row(page, "Rose").focus();
    await expect(row(page, "Rose")).toBeInViewport({ ratio: 1 });
    const rose = await box(row(page, "Rose"));
    const put = await box(ash(page));
    if (side === "bottom") expect(rose.y + rose.height).toBeLessThanOrEqual(put.y);
    else expect(rose.x + rose.width).toBeLessThanOrEqual(put.x);
    await expand(page);
    await expect(titleIn(ash(page))).toHaveValue("Ash");
    expect(await pageWidth(page)).toBeLessThanOrEqual(width);
  });
}

test("below the page and collapsed they can be read in every skin", async ({ page }) => {
  test.setTimeout(180_000);
  await openScene(page, "Ash");
  await openScene(page, "Snow");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await page.setViewportSize({ width: 1400, height: 900 });
      await choose(page, skin);
      await collapse(page);
      await expectAccessible(page);
      await expectTitleInReach(snow(page));
      await page.setViewportSize({ width: 320, height: 640 });
      await expect(snow(page)).toHaveAttribute("data-dock", "bottom");
      await expectAccessible(page);
      await expectTitleInReach(snow(page));
      await expand(page);
      await expectAccessible(page);
      await expectTitleInReach(snow(page));
    });
  }
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("they take turns, collapse and open again", async ({ page }) => {
    await openScene(page, "Ash");
    await openScene(page, "Snow");
    await page.setViewportSize({ width: 320, height: 640 });
    await page
      .getByRole("tablist", { name: "Inspectors at the bottom" })
      .getByRole("tab", { name: "Ash" })
      .tap();
    await expect(titleIn(ash(page))).toBeVisible();
    await collapse(page, "tap");
    await expect(titleIn(ash(page))).toBeHidden();
    await expand(page, "tap");
    await expect(titleIn(ash(page))).toBeVisible();
    await page.setViewportSize({ width: 1400, height: 900 });
    await inspectorTab(page, "right", "Snow").tap();
    await expect(titleIn(snow(page))).toBeVisible();
  });
});
