import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseIn, inspectorNamed, inspectorTab, optionsOf } from "./inspector.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";

const LONG = "The long walk home through the rain and the snow and past the mill";

/** Eight scenes in the first chapter. Two have one name, which the chapter has too. */
function many(): Story {
  const story = example();
  const [first] = story.scenes;
  const titles = ["Ash", "Ash", LONG, "Mill", "River", "Bridge", "Gate", "Hearth"];
  return {
    ...story,
    chapters: story.chapters.map((chapter, i) =>
      i === 0 ? { ...chapter, title: "Ash" } : chapter,
    ),
    scenes: titles.map((title, i) => ({ ...first, id: `s${i}`, title })),
  };
}

const strip = (page: Page) => page.getByRole("tablist", { name: "Inspectors on the right" });
const tabs = (page: Page) => strip(page).getByRole("tab");

async function openAll(page: Page, count: number) {
  for (let i = 0; i < count; i++) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.locator(`[role="row"][data-scene="s${i}"]`).focus();
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.keyboard.press("Enter");
  }
  if (count > 1) await expect(tabs(page)).toHaveCount(count);
}

/** Whether all of it is within the row. Browsers scroll by whole pixels, and tabs have parts of one. */
async function expectInRow(page: Page, tab: Locator) {
  const [inside, outside] = [
    await tab.boundingBox(),
    await strip(page).locator("..").boundingBox(),
  ];
  if (!inside || !outside) throw new Error("It doesn’t show");
  expect(inside.x).toBeGreaterThan(outside.x - 1);
  expect(inside.x + inside.width).toBeLessThan(outside.x + outside.width + 1);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, many());
});

test("equal names say where each is, and a long one ends early", async ({ page }) => {
  await openAll(page, 1);
  // With one there is nothing to choose from.
  await expect(strip(page)).toHaveCount(0);
  await openAll(page, 3);
  await button(page, "Menu of Ash").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector" }).press("Enter");
  await expect(tabs(page)).toHaveText([
    "Ash Chapter 1, Scene 1",
    "Ash Chapter 1, Scene 2",
    LONG,
    "Ash Chapter 1",
  ]);
  await expectAccessible(page);
  // The words of each are within it.
  const spills = await tabs(page).evaluateAll(
    (all) => all.filter(({ scrollWidth, clientWidth }) => scrollWidth > clientWidth).length,
  );
  expect(spills).toBe(0);
  const long = inspectorTab(page, "right", LONG);
  await expect(long).toHaveAttribute("title", LONG);
  await long.click();
  await expectInRow(page, long);

  // Once the names differ, they are enough.
  const second = inspectorTab(page, "right", "Ash Chapter 1, Scene 2");
  await second.click();
  await inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 2 — Ash")
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("Cinders");
  await expect(inspectorTab(page, "right", "Cinders")).toBeVisible();
  await expect(inspectorTab(page, "right", "Ash Chapter 1, Scene 1")).toHaveCount(1);
});

test("the open one is in sight among many, by keys and by clicks at the edge", async ({ page }) => {
  await openAll(page, 8);
  const last = inspectorTab(page, "right", "Hearth");
  await expect(last).toHaveAttribute("aria-selected", "true");
  await expectInRow(page, last);
  const scrolled = await page.evaluate(() => window.scrollY);
  await last.press("ArrowRight");
  const first = inspectorTab(page, "right", "Ash Chapter 1, Scene 1");
  await expect(first).toBeFocused();
  await expectInRow(page, first);
  await first.press("End");
  await expect(last).toBeFocused();
  await expectInRow(page, last);
  await last.press("Home");
  await expect(first).toBeFocused();

  // With the mouse alone: what can be seen of the next one is enough to get there.
  for (let i = 1; i < 8; i++) {
    const next = tabs(page).nth(i);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    const [box, row] = [await next.boundingBox(), await strip(page).locator("..").boundingBox()];
    if (!box || !row) throw new Error("It doesn’t show");
    const seen = Math.min(box.x + box.width, row.x + row.width) - box.x;
    expect(seen).toBeGreaterThanOrEqual(24);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.mouse.click(box.x + Math.min(seen, box.width) / 2, box.y + box.height / 2);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(next).toHaveAttribute("aria-selected", "true");
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expectInRow(page, next);
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);

  // The dock gets narrower with the window, and the open one doesn’t slip out.
  await tabs(page).last().press("Home");
  await tabs(page).nth(0).press("ArrowRight");
  await tabs(page).nth(1).press("ArrowRight");
  await tabs(page).nth(2).press("ArrowRight");
  await page.setViewportSize({ width: 1090, height: 900 });
  await expect(async () => expectInRow(page, tabs(page).nth(3))).toPass({ timeout: 5000 });
  await page.setViewportSize({ width: 1400, height: 900 });
  await expectAccessible(page);
});

test("closing or moving the open one shows the one before it, with what was typed", async ({
  page,
}) => {
  await openAll(page, 1);
  await button(page, "Menu of Ash").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector" }).press("Enter");
  const chapter = inspectorNamed(page, /^Chapter Inspector/);
  const title = chapter.getByRole("textbox", { name: "Title", exact: true });
  await title.fill("Not saved yet");
  await page.locator('[role="row"][data-scene="s3"]').focus();
  await page.keyboard.press("Enter");
  await expect(chapter).toHaveCount(0);
  await expect(tabs(page)).toHaveCount(3);

  const mill = "Scene Inspector: Chapter 1, Scene 4 — Mill";
  await chooseIn(optionsOf(page, mill), "Move to the left", "click");
  await expect(tabs(page)).toHaveCount(2);
  await expect(title).toHaveValue("Not saved yet");
  await expect(inspectorNamed(page, mill)).toBeVisible();
  await chooseIn(optionsOf(page, mill), "Move to the right", "click");
  await expect(tabs(page)).toHaveCount(3);
  await button(page, `Close ${mill}`).click();
  await expect(title).toHaveValue("Not saved yet");
});
