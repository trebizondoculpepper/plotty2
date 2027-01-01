import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { chooseIn, inspectorNamed, optionsOf } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const scene = (page: Page, name: string) =>
  inspectorNamed(page, new RegExp(`^Scene Inspector.* — ${name}$`));
const any = (page: Page) => page.locator("[data-inspector]:not([hidden])");
const docks = (page: Page) => page.getByRole("switch", { name: "Dock new Inspectors" });
const side = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });

const openScene = (page: Page, name: string) =>
  page.getByRole("row", { name, exact: true }).press("Enter");

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, example());
});

test("new Inspectors open at the left, and one that is open stays", async ({ page }) => {
  await openScene(page, "Ash");
  await expect(scene(page, "Ash")).toHaveAttribute("data-dock", "right");
  await chooseInMenu(page, "System settings");
  await side(page, "Right").press("ArrowLeft");
  await expect(side(page, "Left")).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toBeHidden();
  await expect(scene(page, "Ash")).toHaveAttribute("data-dock", "right");
  await openScene(page, "Snow");
  await expect(scene(page, "Snow")).toHaveAttribute("data-dock", "left");
  // One that is moved is no choice for the next.
  await chooseIn(
    optionsOf(page, "Scene Inspector: Chapter 1, Scene 2 — Snow"),
    "Move to the right",
    "click",
  );
  await openScene(page, "Rose");
  await expect(scene(page, "Rose")).toHaveAttribute("data-dock", "left");
});

test("with docking off they float, also after the page was closed", async ({ page }) => {
  await chooseInMenu(page, "System settings");
  await side(page, "Left").check();
  await docks(page).press("Space");
  await expect(docks(page)).not.toBeChecked();
  await expect(settings(page)).toContainText(
    "The side counts again once new Inspectors are docked",
  );
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(any(page)).toHaveCount(1);
  await expect(any(page)).not.toHaveAttribute("data-dock");
  await expectAutosaved(page);
  await page.reload();
  await expect(any(page)).toHaveCount(1);
  await expect(any(page)).not.toHaveAttribute("data-dock");
  // One that floats can still be docked by itself.
  await chooseIn(optionsOf(page), "Dock at the right", "click");
  await expect(any(page)).toHaveAttribute("data-dock", "right");

  await button(page, "Close Scene Inspector").click();

  // The side was kept meanwhile, and the defaults bring back the right.
  await chooseInMenu(page, "System settings");
  await expect(side(page, "Left")).toBeChecked();
  await docks(page).press("Space");
  await page.keyboard.press("Escape");
  await openScene(page, "Ash");
  await expect(scene(page, "Ash")).toHaveAttribute("data-dock", "left");
  await chooseInMenu(page, "System settings");
  const restore = button(page, "Restore defaults for Inspectors");
  await restore.press("Enter");
  await expect(
    settings(page).getByText("New Inspectors are docked at the right, and several can be open."),
  ).toBeVisible();
  await expect(restore).toBeFocused();
  await expect(side(page, "Right")).toBeChecked();
  await expect(docks(page)).toBeChecked();
  await page.keyboard.press("Escape");
  await openScene(page, "Snow");
  await expect(scene(page, "Snow")).toHaveAttribute("data-dock", "right");
});

test("the choices can be read in every skin", async ({ page }) => {
  for (const skin of SKIN_NAMES) {
    await choose(page, skin);
    await chooseInMenu(page, "System settings");
    await docks(page).scrollIntoViewIfNeeded();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
  }
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the choices fit, and Inspectors open below the page whatever is chosen", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await chooseInMenu(page, "System settings");
    await docks(page).tap();
    await docks(page).tap();
    await side(page, "Left").tap();
    for (const part of [docks(page), side(page, "Left"), side(page, "Right")]) {
      await part.scrollIntoViewIfNeeded();
      await expect(part).toBeInViewport({ ratio: 1 });
    }
    await expect(side(page, "Left")).toBeChecked();
    await button(page, "Restore defaults for Inspectors").scrollIntoViewIfNeeded();
    await expect(button(page, "Restore defaults for Inspectors")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await openScene(page, "Ash");
    await expect(scene(page, "Ash")).toHaveAttribute("data-dock", "bottom");
  });
});
