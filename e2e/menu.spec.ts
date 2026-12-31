import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { chooseInMenu, expectCan, openBlank } from "./open.ts";
import { openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });
const ITEMS = [
  "Undo",
  "Redo",
  "New story",
  "Load story",
  "Save story",
  "Export Markdown",
  "System settings",
  "History",
];

for (const width of [1500, 320]) {
  test(`${width} pixels wide, the keyboard opens the menu and comes back to it`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openBlank(page);
    const menu = button(page, "Menu");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem")).toHaveText(ITEMS);
    await expect(item(page, "New story")).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("End");
    await expect(item(page, "History")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(item(page, "System settings")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(menu).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(settings(page)).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(settings(page)).toHaveCount(0);
    await expect(menu).toBeFocused();
  });
}

test("the menu asks for a file with the keyboard, and a click beside it closes it", async ({
  page,
}) => {
  // Playwright misses a file chooser that comes right after it begins to wait.
  const chooser = page.waitForEvent("filechooser", { timeout: 20_000 });
  await openBlank(page);
  await button(page, "Menu").focus();
  await page.keyboard.press("Enter");
  // Keys that come before the menu has the focus go elsewhere.
  await expect(item(page, "New story")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Load story")).toBeFocused();
  await page.keyboard.press("Enter");
  await chooser;
  await button(page, "Menu").click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.mouse.click(400, 600);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a finger opens the menu and what is in it", async ({ page }) => {
    await openBlank(page);
    await button(page, "Menu").tap();
    await expect(page.getByRole("menuitem")).toHaveText(ITEMS);
    await expectAccessible(page);
    await item(page, "System settings").tap();
    await expect(settings(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test("the menu undoes and redoes what was written in a scene, from another view", async ({
  page,
}) => {
  await openScenes(page);
  await expectCan(page, "Redo", false);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.getByRole("option", { name: "Ash", exact: true }).dblclick();
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  const title = editor.getByRole("textbox", { name: "Title" });
  await title.fill("Embers");
  await editor.getByRole("button", { name: "Close" }).click();

  // Nothing is selected here, and the scene isn’t on this page.
  await page.getByRole("tab", { name: "Ideas" }).click();
  await button(page, "Menu").focus();
  await page.keyboard.press("Enter");
  await expect(item(page, "Undo")).toBeFocused();
  await expect(item(page, "Redo")).toBeDisabled();
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expectSaid(page, /^Undone\./);
  await expect(button(page, "Menu")).toBeFocused();
  await expect(page.getByRole("tab", { name: "Ideas" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(page.getByRole("option", { name: "Ash", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Threads" }).click();
  await chooseInMenu(page, "Redo");
  await expectSaid(page, /^Redone\./);
  await expectCan(page, "Redo", false);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(page.getByRole("option", { name: "Embers", exact: true })).toBeVisible();
});
