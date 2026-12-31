import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { inspectorNamed, inspectorTab, keepAcross } from "./inspector.ts";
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
  await button(page, "Move Chapter Inspector to the left").click();
  await openScene(page, "Ash");
  await button(page, "Float Scene Inspector").click();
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
  const pin = button(page, "Keep across tabs: Chapter Inspector");
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  await pin.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(pin).toBeFocused();
  await openScene(page, "Ash");
  await button(page, "Float Scene Inspector").click();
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
  const pinOfAsh = scene(page, "Ash").getByRole("button", { name: /^Keep across tabs/ });
  await pinOfAsh.press("Space");
  await expect(pinOfAsh).toHaveAttribute("aria-pressed", "false");
  await expect(pinOfAsh).toBeFocused();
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

  test("the pin fits, and does the same", async ({ page }) => {
    await openScene(page, "Ash");
    await page.setViewportSize({ width: 320, height: 640 });
    const pin = button(page, "Keep across tabs: Scene Inspector");
    const box = await pin.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    await pin.tap();
    await expect(pin).toHaveAttribute("aria-pressed", "true");
    await expectAccessible(page);
    // It lies over the tabs.
    await tab(page, "Wheel").press("Enter");
    await expect(scene(page, "Ash")).toBeVisible();
    await pin.tap();
    await tab(page, "Scenes").press("Enter");
    await expect(all(page)).toHaveCount(0);
  });
});
