import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "../open.ts";
import { expectAccessible } from "../accessible.ts";

const row = (page: Page, n: number) => page.getByRole("row", { name: `Scene ${n}` });
const note = (page: Page, n: number) => page.getByRole("textbox", { name: `Note on Scene ${n}` });
const title = (page: Page, n: number) =>
  page.getByRole("gridcell", { name: `Scene ${n}`, exact: true });

async function expectSelected(page: Page, ...scenes: number[]) {
  const names = page.locator("[data-scene][aria-selected=true] td:first-child");
  await expect(names).toHaveText(scenes.map((n) => `Scene ${n}`));
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Add a scene" }).click();
  await expect(row(page, 5)).toBeVisible();
});

test("clicking selects one scene, several, or a range", async ({ page }) => {
  await title(page, 2).click();
  await expectSelected(page, 2);
  await title(page, 4).click({ modifiers: ["ControlOrMeta"] });
  await expectSelected(page, 2, 4);
  await title(page, 2).click({ modifiers: ["ControlOrMeta"] });
  await expectSelected(page, 4);
  await title(page, 1).click({ modifiers: ["Shift"] });
  await expectSelected(page, 1, 2);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
  await expectAccessible(page);
});

test("Escape and a click on an empty place clear the selection", async ({ page }) => {
  await title(page, 2).click();
  await page.keyboard.press("Escape");
  await expectSelected(page);
  await title(page, 2).click();
  await page.getByText("Scenes: 5").click();
  await expectSelected(page);
});

test("the arrow keys select, and the focus goes along", async ({ page }) => {
  await page.getByRole("button", { name: "Add a scene" }).focus();
  await page.keyboard.press("Tab");
  // The scene that was added last wasn't clicked, so Tab starts at the first.
  await expect(row(page, 1)).toBeFocused();
  await expectSelected(page);
  await page.keyboard.press("ArrowDown");
  await expectSelected(page, 1);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expectSelected(page, 2, 3, 4);
  await expect(row(page, 4)).toBeFocused();
  await page.keyboard.press("Shift+ArrowUp");
  await expectSelected(page, 2, 3);
  await page.keyboard.press("ArrowLeft");
  await expectSelected(page, 2);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
  await expectSelected(page, 1);
});

test("a double click opens a scene, and so does Return with one selected", async ({ page }) => {
  await title(page, 3).dblclick();
  await expect(page.getByText("Opened: Scene 3")).toBeVisible();
  // the Scene Inspector has the focus now, and gives it back.
  await page.keyboard.press("Escape");
  await expect(row(page, 3)).toBeFocused();
  await expectSelected(page, 3);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Opened: Scene 4")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Opened: Scene 4")).toBeVisible();
});

test("while someone types in a scene, the keys change only the text", async ({ page }) => {
  await title(page, 1).click();
  await title(page, 3).click({ modifiers: ["ControlOrMeta"] });
  await page.keyboard.press("Tab");
  await expect(note(page, 3)).toBeFocused();
  await page.keyboard.type("Fog");
  for (const key of ["ArrowLeft", "ArrowUp", "Shift+ArrowRight", "Enter", "Escape"]) {
    await page.keyboard.press(key);
  }
  await expect(note(page, 3)).toBeFocused();
  await expect(note(page, 3)).toHaveValue("Fog");
  await expectSelected(page, 1, 3);
  await expect(page.getByText("Opened: nothing")).toBeVisible();
});

test("a click in a field of a scene selects it and leaves the cursor there", async ({ page }) => {
  await note(page, 2).click();
  await expect(note(page, 2)).toBeFocused();
  await expectSelected(page, 2);
  await note(page, 2).fill("Fog and rain");
  await note(page, 2).dblclick();
  await expect(page.getByText("Opened: nothing")).toBeVisible();
});

test("the selection goes with the view, and the last clicked scene stays", async ({ page }) => {
  await title(page, 3).click();
  await page.getByRole("tab", { name: "Trial notes" }).click();
  await expect(page.getByText("Last clicked: Scene 3")).toBeVisible();
  await page.getByRole("tab", { name: "Trial scenes" }).click();
  await expectSelected(page);
  // Tab reaches that scene, and none of the others.
  await expect(page.locator("[data-scene][tabindex='0']")).toHaveCount(1);
  await expect(row(page, 3)).toHaveAttribute("tabindex", "0");
});

test("a scene that Undo takes away is no longer selected", async ({ page }) => {
  await title(page, 1).click();
  await title(page, 5).click({ modifiers: ["Shift"] });
  await expectSelected(page, 1, 2, 3, 4, 5);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByText("Scenes: 0")).toBeVisible();
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(row(page, 5)).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a tap selects a scene", async ({ page }) => {
    await title(page, 4).tap();
    await expectSelected(page, 4);
  });
});
