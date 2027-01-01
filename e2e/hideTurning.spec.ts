import { expect, test, type Page } from "@playwright/test";
import { middleOf, SIZE, STORY_RIM } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { expectCan, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";
import { chooseLayout, gear, options } from "./wheelBar.ts";

const controls = (page: Page) => page.getByRole("group", { name: "Turning", exact: true });
const hide = (page: Page) => button(page, "Hide rotation controls");
const show = (page: Page) => page.getByRole("switch", { name: "Show rotation controls" });
const story = (page: Page) => page.getByRole("slider", { name: "Rotate Story" });
const drawing = (page: Page) => page.getByRole("group", { name: "Wheel", exact: true });
const ash = (page: Page) =>
  page.getByRole("option", { name: "Ash", exact: true }).locator("path").first();
const HIDDEN = "Rotation controls are hidden. Show them again in View options.";

async function openWheel(page: Page) {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(controls(page)).toBeVisible();
}

test("the keys hide the rotation controls and bring them back", async ({ page }) => {
  await openWheel(page);
  await story(page).fill("90");
  const before = await ash(page).getAttribute("d");
  await hide(page).focus();
  await page.keyboard.press("Enter");
  await expect(controls(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  await expect(gear(page)).toBeInViewport();
  await expect(gear(page)).toHaveAccessibleDescription(/Rotation controls: Hidden$/);
  await expect(page.getByText(HIDDEN)).toBeAttached();
  expect(await ash(page).getAttribute("d")).toBe(before);
  await expectAccessible(page);

  await page.keyboard.press("Enter");
  await expect(show(page)).not.toBeChecked();
  await expectAccessible(page);
  await show(page).focus();
  await page.keyboard.press("Space");
  await expect(show(page)).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  await expect(gear(page)).not.toHaveAccessibleDescription(/Rotation controls/);
  await expect(page.getByText(HIDDEN)).toHaveCount(0);
  await expect(story(page)).toHaveValue("90");
  await expect(page.getByRole("slider", { name: "Rotate Unplaced" })).toBeEnabled();
  await expectInFile(page, true);
});

test("they stay hidden while the wheel turns, after a refresh and in another story", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await openWheel(page);
  // Far down the page, where the gear isn't in sight.
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const where = () => drawing(page).evaluate((wheel) => wheel.getBoundingClientRect().top);
  const top = await where();
  await hide(page).click();
  await expect(controls(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  expect(await where()).toBe(top);

  // The ring still turns it, and that doesn't bring the box back.
  await page.evaluate(() => scrollTo(0, 0));
  const turned = await ash(page).getAttribute("d");
  const box = await drawing(page).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const radius = (middleOf(STORY_RIM) * box.width) / SIZE;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x - radius, y);
  await page.mouse.down();
  await page.mouse.move(x - radius * Math.cos(0.5), y - radius * Math.sin(0.5), { steps: 4 });
  await page.mouse.up();
  await expect(ash(page)).not.toHaveAttribute("d", turned ?? "");
  await expect(controls(page)).toHaveCount(0);
  await expectCan(page, "Undo", false);

  await page.reload();
  await expect(drawing(page)).toBeVisible();
  await expect(controls(page)).toHaveCount(0);
  await loadFile(page, { ...example(), title: "Another" });
  await expect(page.getByRole("option", { name: "Ash", exact: true })).toBeVisible();
  await expect(controls(page)).toHaveCount(0);

  // By chapter there is no such box, and so no switch.
  await chooseLayout(page, "By chapter");
  await gear(page).click();
  await expect(options(page)).toBeVisible();
  await expect(show(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await chooseLayout(page, "Book");
  await expect(controls(page)).toHaveCount(0);
});

test.describe("with a finger on a small page", () => {
  test.use({ hasTouch: true });
  test("the button is large enough, and the box is no wider than the page", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openWheel(page);
    const box = await hide(page).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const top = (await drawing(page).boundingBox())?.y;
    await hide(page).tap();
    await expect(controls(page)).toHaveCount(0);
    expect((await drawing(page).boundingBox())?.y).toBe(top);
    // The tools are where the box was, and not in the middle of the window.
    const tools = await page.getByRole("group", { name: "Scene tools" }).boundingBox();
    expect((tools?.y ?? 0) + (tools?.height ?? 0)).toBeGreaterThan(640);
    await gear(page).tap();
    await show(page).tap();
    await page.keyboard.press("Escape");
    await expect(controls(page)).toBeVisible();
  });
});

for (const [how, use, least] of [
  ["a wide window", { viewport: { width: 1400, height: 900 } }, 28],
  ["a narrow window", { viewport: { width: 320, height: 800 } }, 28],
  ["a phone", { viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true }, 44],
] as const)
  test.describe(how, () => {
    test.use(use);

    test(`the sign is small and easy to press in ${how}`, async ({ page }) => {
      await openWheel(page);
      const sign = hide(page).locator("span");
      const edge = () => sign.evaluate((element) => getComputedStyle(element).borderTopColor);
      await hide(page).scrollIntoViewIfNeeded();
      const quiet = await edge();
      expect(quiet).toBe("rgba(0, 0, 0, 0)");
      const box = await hide(page).boundingBox();
      if (!box) throw new Error("The button isn’t drawn");
      expect(box.width).toBeGreaterThanOrEqual(least);
      expect(box.height).toBeGreaterThanOrEqual(least);
      expect((await sign.boundingBox())?.width).toBeLessThanOrEqual(20);
      for (const other of await controls(page).locator("input, button").all()) {
        if ((await other.getAttribute("aria-label")) === "Hide rotation controls") continue;
        const next = await other.boundingBox();
        if (!next) throw new Error("A control isn’t drawn");
        const isApart =
          next.x + next.width <= box.x ||
          box.x + box.width <= next.x ||
          next.y + next.height <= box.y ||
          box.y + box.height <= next.y;
        expect(isApart).toBe(true);
      }
      // By keys, so that the focus shows.
      await hide(page).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(hide(page)).toBeFocused();
      await expect.poll(edge).not.toBe(quiet);
      await expectAccessible(page);
    });
  });
