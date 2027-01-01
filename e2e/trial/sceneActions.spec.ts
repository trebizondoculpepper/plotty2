import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../accessible.ts";
import { closeAutosaveNews, openBlank } from "../open.ts";

const list = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const scene = (page: Page, n: number) =>
  page.getByRole("option", { name: `Scene ${n}`, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const menu = (page: Page) => page.getByRole("menu", { name: "Scene" });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });

async function expectLists(page: Page, one: number[], two: number[], unplaced: number[]) {
  for (const [name, scenes] of [
    ["Chapter 1", one],
    ["Chapter 2", two],
    ["Unplaced", unplaced],
  ] as const) {
    await expect(list(page, name).getByRole("option")).toHaveText(
      scenes.map((n) => new RegExp(`Scene ${n}$`)),
    );
  }
}

async function middleOf(page: Page, n: number) {
  const box = await scene(page, n).boundingBox();
  if (!box) throw new Error(`Scene ${n} doesn't show`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
  await page.getByRole("tab", { name: "Trial moves" }).click();
  await button(page, "Fill the story").click();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await page.clock.runFor(1000);
  await closeAutosaveNews(page);
});

test("a right click opens a menu for that scene, which the keys go through", async ({ page }) => {
  await scene(page, 1).click();
  await scene(page, 2).click({ button: "right" });
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");
  await expect(scene(page, 1)).toHaveAttribute("aria-selected", "false");
  await expect(page.getByRole("menuitem")).toHaveText([
    "Scene Inspector",
    "Add note…",
    "Link existing idea…",
    /^Stamps/,
    /^Change colour/,
    "Move to…",
    "Get Info",
    "Unplace",
    "Delete",
  ]);
  await expect(item(page, "Scene Inspector")).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Move to…")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Get Info")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Unplace")).toBeFocused();
  // A letter looks for an item, and does nothing to the scenes.
  await page.keyboard.press("d");
  await expect(item(page, "Delete")).toBeFocused();
  await page.keyboard.press("Backspace");
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  // Escape closed only the menu.
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");
  await expect(scene(page, 2)).toBeFocused();
});

test("Scene Inspector shows the scene in the editor, and closing that goes back to it", async ({
  page,
}) => {
  await scene(page, 4).click({ button: "right" });
  await item(page, "Scene Inspector").press("Enter");
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  await expect(editor.getByRole("textbox", { name: "Title" })).toHaveValue("Scene 4");
  await expect(editor.getByRole("textbox", { name: "Title" })).toBeFocused();
  await expect(menu(page)).toHaveCount(0);
  await button(page, "Close Scene Inspector").click();
  await expect(scene(page, 4)).toBeFocused();
});

test("the menu is for all selected scenes when the scene is one of them", async ({ page }) => {
  await scene(page, 2).click();
  await scene(page, 3).click({ modifiers: ["ControlOrMeta"] });
  await scene(page, 6).click({ modifiers: ["ControlOrMeta"] });
  await scene(page, 3).click({ button: "right" });
  await expect(page.getByRole("menuitem")).toHaveText([
    "Create narrative relationship…",
    /^Stamp 3 scenes/,
    /^Change colour of 3 scenes/,
    "Move 3 scenes to…",
    /^Get Info/,
    "Unplace 2 scenes",
    "Delete 3 scenes",
  ]);
  await item(page, "Unplace 2 scenes").click();
  await expectLists(page, [1], [4, 5], [6, 2, 3]);
  await expect(scene(page, 3)).toBeFocused();
  await page.clock.runFor(1000);
  await scene(page, 3).click({ button: "right" });
  await expect(page.getByRole("menuitem")).toHaveText([
    "Create narrative relationship…",
    /^Stamp 3 scenes/,
    /^Change colour of 3 scenes/,
    "Move 3 scenes to…",
    /^Get Info/,
    "Delete 3 scenes",
  ]);
});

test("Delete in the menu needs a second click before another item is reached", async ({ page }) => {
  await scene(page, 5).click({ button: "right" });
  await item(page, "Delete").click();
  await expect(item(page, "Click again to confirm")).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(item(page, "Click again to confirm")).toBeVisible();
  await page.keyboard.press("ArrowUp");
  await item(page, "Delete").click();
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await item(page, "Click again to confirm").click();
  await expect(menu(page)).toHaveCount(0);
  await expectLists(page, [1, 2, 3], [4], [6]);
  await expect(scene(page, 6)).toBeFocused();
  await expect(page.getByText("Deleted “Scene 5”.")).toBeVisible();
});

for (const key of ["Delete", "Backspace"]) {
  test(`${key} deletes the selected scenes, and the message brings them back`, async ({ page }) => {
    await scene(page, 2).click();
    await scene(page, 3).click({ modifiers: ["Shift"] });
    await page.keyboard.press(key);
    await expectLists(page, [1], [4, 5], [6]);
    await expect(page.getByText("Deleted 2 scenes.")).toBeVisible();
    // The next scene has the focus, but isn't selected, so the key does nothing more.
    await expect(scene(page, 4)).toBeFocused();
    await page.keyboard.press(key);
    await expectLists(page, [1], [4, 5], [6]);
    await expectAccessible(page);
    await page.locator("output").getByRole("button", { name: "Undo" }).click();
    await expectLists(page, [1, 2, 3], [4, 5], [6]);
    await expect(page.getByText("Deleted 2 scenes.")).toHaveCount(0);
    await expect(scene(page, 2)).toBeFocused();
  });
}

test("the message goes when something else changes, and the keys never act on a text", async ({
  page,
}) => {
  await scene(page, 1).click();
  await page.getByRole("textbox", { name: "Something to type" }).focus();
  await page.keyboard.type("up");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Delete");
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
  await scene(page, 1).click();
  await page.keyboard.press("Delete");
  await expect(page.getByText("Deleted “Scene 1”.")).toBeVisible();
  await page.clock.runFor(1000);
  await scene(page, 2).click();
  await page.keyboard.press("u");
  await expectLists(page, [3], [4, 5], [6, 2]);
  await expect(page.getByText("Deleted “Scene 1”.")).toHaveCount(0);
});

test("after the last scene the focus is on Undo", async ({ page }) => {
  await scene(page, 1).click();
  await scene(page, 6).click({ modifiers: ["Shift"] });
  await page.keyboard.press("Delete");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(page.locator("output").getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expectLists(page, [1, 2, 3], [4, 5], [6]);
});

test("a click outside and the wheel of the mouse close the menu, and nothing else", async ({
  page,
}) => {
  await scene(page, 2).click({ button: "right" });
  await page.mouse.click(5, 5);
  await expect(menu(page)).toHaveCount(0);
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");
  await scene(page, 2).click({ button: "right" });
  await expect(menu(page)).toBeVisible();
  await page.mouse.wheel(0, 50);
  await expect(menu(page)).toHaveCount(0);
});

test("the menu stays inside a small window", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 420 });
  await scene(page, 6).scrollIntoViewIfNeeded();
  const box = await scene(page, 6).boundingBox();
  if (!box) throw new Error("Scene 6 doesn't show");
  await scene(page, 6).click({ button: "right", position: { x: box.width - 4, y: 4 } });
  // What doesn't fit is reached by scrolling the menu.
  const place = await page.getByRole("dialog", { name: "Scene menu" }).boundingBox();
  if (!place) throw new Error("The menu doesn't show");
  expect(place.x).toBeGreaterThanOrEqual(0);
  expect(place.y).toBeGreaterThanOrEqual(0);
  expect(place.x + place.width).toBeLessThanOrEqual(500);
  expect(place.y + place.height).toBeLessThanOrEqual(420);
  await page.mouse.move(place.x + 20, place.y + 40);
  await page.mouse.wheel(0, 200);
  const last = menu(page).getByRole("menuitem", { name: "Delete" });
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(menu(page)).toHaveCount(1);
});

test("holding the mouse still opens the menu, and moving it doesn't", async ({ page }) => {
  const { x, y } = await middleOf(page, 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, y);
  await page.clock.runFor(1000);
  await expect(menu(page)).toHaveCount(0);
  await page.mouse.up();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.clock.runFor(500);
  await expect(menu(page)).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(menu(page)).toBeVisible();
  await page.mouse.up();
  await expect(menu(page)).toBeVisible();
  await expect(scene(page, 2)).toHaveAttribute("aria-selected", "true");
  await item(page, "Unplace").click();
  await expectLists(page, [1, 3], [4, 5], [6, 2]);
});

test.describe("by touch", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a finger held on a scene opens its menu", async ({ page }) => {
    const { x, y } = await middleOf(page, 4);
    const touch = await page.context().newCDPSession(page);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await page.clock.runFor(600);
    await expect(menu(page)).toBeVisible();
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(menu(page)).toBeVisible();
    await expectAccessible(page);
    await item(page, "Unplace").tap();
    await expectLists(page, [1, 2, 3], [5], [6, 4]);
  });
});
