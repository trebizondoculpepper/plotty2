import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import {
  chooseIn,
  expectOn,
  inspectorNamed,
  inspectorTab,
  keepAcross,
  optionsOf,
} from "./inspector.ts";
import { expectCan, loadFile } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const scene = (page: Page, name: string) =>
  inspectorNamed(page, new RegExp(`^Scene Inspector: .* — ${name}$`));
const storm = (page: Page) => inspectorNamed(page, /^Chapter Inspector: .*Storm/);
const all = (page: Page) => page.locator("[data-inspector]:visible");

async function openScene(page: Page, name: string) {
  await page.getByRole("row", { name, exact: true }).press("Enter");
  await expect(scene(page, name)).toBeVisible();
}

async function openOnWheel(page: Page, id: string) {
  await page.locator(`[data-scene="${id}"]`).first().press("Enter");
  await page.locator(`[data-scene="${id}"]`).first().press("Enter");
}

async function openStorm(page: Page) {
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
  await expect(storm(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openScenes(page, example());
});

test("each waits in its own tab, as it was left", async ({ page }) => {
  await openStorm(page);
  const title = storm(page).getByRole("textbox", { name: "Title", exact: true });
  await title.fill("Thunder");
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Move to the left", "click");
  await openScene(page, "Ash");
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  const before = await scene(page, "Ash").boundingBox();

  await tab(page, "Wheel").click();
  await expect(all(page)).toHaveCount(0);
  await expect(tab(page, "Wheel")).toBeFocused();
  await expect(page.getByRole("complementary", { name: "Inspectors" })).toHaveCount(0);
  await expectAccessible(page);
  // Escape is for what shows.
  await page.keyboard.press("Escape");
  await openOnWheel(page, "ssnow");
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(all(page)).toHaveCount(1);

  await tab(page, "Scenes").press("Enter");
  await expect(tab(page, "Scenes")).toBeFocused();
  await expect(all(page)).toHaveCount(2);
  await expect(title).toHaveValue("Thunder");
  await expect(storm(page)).toHaveAttribute("data-dock", "left");
  expect(await scene(page, "Ash").boundingBox()).toEqual(before);
  await tab(page, "Wheel").click();
  await expect(scene(page, "Snow")).toBeVisible();
});

test("several can be kept across tabs, docked or floating, beside those of the tab", async ({
  page,
}) => {
  await openStorm(page);
  const options = optionsOf(page, "Chapter Inspector");
  await expectOn(options, "Keep across tabs", false);
  await chooseIn(options, "Keep across tabs");
  await expect(options).toBeFocused();
  await expectSaid(page, "“Keep across tabs” is on for Chapter Inspector.");
  await expectOn(options, "Keep across tabs", true);
  await openScene(page, "Ash");
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  await keepAcross(scene(page, "Ash"));
  await openScene(page, "Rose");
  await expectAccessible(page);

  await tab(page, "Wheel").click();
  await expect(all(page)).toHaveCount(2);
  await expect(storm(page)).toBeVisible();
  await expect(scene(page, "Ash")).toBeVisible();
  // It has the dock for itself here, without a tab for the other one.
  await expect(page.getByRole("tablist", { name: /^Inspectors on/ })).toHaveCount(0);
  await openOnWheel(page, "ssnow");
  await expect(inspectorTab(page, "right", "Snow")).toHaveAttribute("aria-selected", "true");

  // Let go here, it is of this tab, and keeps the focus.
  const ofAsh = optionsOf(scene(page, "Ash"));
  await chooseIn(ofAsh, "Keep across tabs");
  await expect(ofAsh).toBeFocused();
  await expectOn(ofAsh, "Keep across tabs", false);
  await tab(page, "Scenes").click();
  await expect(scene(page, "Ash")).toHaveCount(0);
  await expect(inspectorTab(page, "right", "Rose")).toBeVisible();
  // Nothing of it is a step.
  await expectCan(page, "Undo", false);

  await loadFile(page, { ...example(), title: "Other" });
  for (const name of ["Scenes", "Wheel"]) {
    await tab(page, name).click();
    await expect(all(page)).toHaveCount(0);
  }
});

test("what is open in another tab shows here too, and is never there twice", async ({ page }) => {
  await openScene(page, "Ash");
  const words = scene(page, "Ash").getByRole("textbox", { name: "Title", exact: true });
  await words.fill("Embers");
  await tab(page, "Wheel").click();
  await openOnWheel(page, "sash");
  await expect(scene(page, "Embers")).toBeVisible();
  await expect(page.locator("[data-inspector]")).toHaveCount(1);
  await tab(page, "Scenes").click();
  await expect(scene(page, "Embers")).toBeVisible();
  await button(page, "Close Scene Inspector").click();
  await tab(page, "Wheel").click();
  await expect(all(page)).toHaveCount(0);
});

test("the one that follows is of a tab too, and its button brings it", async ({ page }) => {
  const follower = page.getByRole("button", { name: "Scene Inspector", exact: true });
  await page.getByRole("row", { name: "Ash", exact: true }).dispatchEvent("click");
  await follower.click();
  await expect(scene(page, "Ash")).toBeVisible();
  await openScene(page, "Rose");
  await tab(page, "Wheel").click();
  await expect(follower).toHaveAttribute("aria-expanded", "false");
  await page.locator('[data-scene="ssnow"]').first().dispatchEvent("click");
  await expect(all(page)).toHaveCount(0);
  // In its own tab it is as it was left.
  await tab(page, "Scenes").click();
  await expect(inspectorTab(page, "right", "Ash")).toBeVisible();
  await tab(page, "Wheel").click();
  await follower.click();
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(follower).toHaveAttribute("aria-expanded", "true");
  // This scene has one of its own, in the other tab.
  await page.locator('[data-scene="srose"]').first().dispatchEvent("click");
  await expect(inspectorTab(page, "right", "Rose")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("[data-inspector]")).toHaveCount(2);
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the options fit, and keep it", async ({ page }) => {
    await openScene(page, "Ash");
    await page.setViewportSize({ width: 320, height: 640 });
    const options = optionsOf(page, "Scene Inspector");
    const box = await options.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    await chooseIn(options, "Keep across tabs", "tap");
    await expectOn(options, "Keep across tabs", true);
    await expectAccessible(page);
    // It lies over the tabs.
    await tab(page, "Wheel").press("Enter");
    await expect(scene(page, "Ash")).toBeVisible();
    await chooseIn(options, "Keep across tabs", "tap");
    await tab(page, "Scenes").press("Enter");
    await expect(all(page)).toHaveCount(0);
  });
});
