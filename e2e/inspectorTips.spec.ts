import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { chooseIn, inspectorNamed, optionsOf } from "./inspector.ts";
import { openScenes } from "./scenes.ts";

const inspector = (page: Page) => inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
const close = (page: Page) => page.getByRole("button", { name: "Close Scene Inspector" });
const tip = (page: Page) => page.locator("[data-tip]");

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("It has no box");
  return found;
}

/** The tip with these words is inside the window, whole, and covers neither button. */
async function expectTip(page: Page, words: string) {
  await expect(tip(page)).toHaveText(words);
  const size = page.viewportSize();
  if (!size) throw new Error("There is no window");
  const { x, y, width, height } = await box(tip(page));
  expect(x).toBeGreaterThanOrEqual(0);
  expect(y).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(size.width);
  expect(y + height).toBeLessThanOrEqual(size.height);
  const others = await Promise.all([optionsOf(page), close(page)].map(box));
  for (const other of others) {
    const isBeside = x + width <= other.x || other.x + other.width <= x;
    expect(isBeside || y + height <= other.y || other.y + other.height <= y).toBe(true);
  }
}

const places: readonly (readonly [string, number, readonly string[]])[] = [
  ["at the right", 1280, []],
  ["at the left", 1280, ["Move to the left"]],
  ["floating", 1280, ["Float over the page"]],
  ["collapsed at the right", 1280, ["Collapse"]],
  ["collapsed at the left", 1280, ["Move to the left", "Collapse"]],
  ["at the bottom", 320, []],
  ["collapsed at the bottom", 320, ["Collapse"]],
];
for (const [where, width, options] of places) {
  test(`“⋮” and “×” say what they do, ${where}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openScenes(page);
    await page.getByRole("row", { name: /^Ash/ }).press("Enter");
    for (const option of options) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      await chooseIn(optionsOf(page), option);
    }

    // With the keys, and Escape closes the tip first.
    await close(page).focus();
    await page.keyboard.press("Shift+Tab");
    await expect(optionsOf(page)).toBeFocused();
    await expectTip(page, "Inspector options");
    await expectAccessible(page);
    await page.keyboard.press("Tab");
    await expect(close(page)).toBeFocused();
    await expectTip(page, "Close");
    // It would only say the name again.
    await expect(close(page)).toHaveAccessibleDescription("");
    await expect(optionsOf(page)).toHaveAccessibleDescription("");
    await page.keyboard.press("Escape");
    await expect(tip(page)).toHaveCount(0);
    await expect(inspector(page)).toBeVisible();
    await expect(close(page)).toBeFocused();

    // With the mouse, which can go to the tip. It moves before it comes to the button.
    await page.mouse.move(2, 2);
    await optionsOf(page).hover();
    await expectTip(page, "Inspector options");
    const { x, y, width: across, height } = await box(tip(page));
    await page.mouse.move(x + across / 2, y + height / 2, { steps: 5 });
    await page.waitForTimeout(700);
    await expectTip(page, "Inspector options");
    await page.mouse.move(2, 2);
    await expect(tip(page)).toHaveCount(0);
    await close(page).hover();
    await expectTip(page, "Close");
    await page.mouse.move(2, 2);
    await expect(tip(page)).toHaveCount(0);

    await close(page).focus();
    await page.keyboard.press("Escape");
    await expect(inspector(page)).toHaveCount(0);
  });
}

test("a tap shows no tip, and does what the button does", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 800 },
  });
  const page = await context.newPage();
  await openScenes(page);
  await page.getByRole("row", { name: /^Ash/ }).press("Enter");
  await optionsOf(page).tap();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await close(page).tap();
  await expect(inspector(page)).toHaveCount(0);
  await expect(tip(page)).toHaveCount(0);
  await context.close();
});
