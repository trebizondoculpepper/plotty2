import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "../open.ts";

const undo = (page: Page) => page.getByRole("button", { name: "Undo" });
const redo = (page: Page) => page.getByRole("button", { name: "Redo" });
const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });
const panel = (page: Page) => page.getByRole("tabpanel");

/** Two steps: a scene, and another one after more than 0.7 seconds. */
async function addTwoScenes(page: Page) {
  const add = page.getByRole("button", { name: "Add a scene" });
  await add.click();
  await page.clock.runFor(1000);
  await add.click();
  await expect(panel(page)).toContainText("Scenes: 2");
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
});

test("the buttons undo and redo, and are off when there is nothing to do", async ({ page }) => {
  await expect(undo(page)).toBeDisabled();
  await expect(redo(page)).toBeDisabled();
  await addTwoScenes(page);
  await undo(page).click();
  await expect(panel(page)).toContainText("Scenes: 1");
  await undo(page).press("Enter");
  await expect(panel(page)).toContainText("Scenes: 0");
  await expect(undo(page)).toBeDisabled();
  await expect(undo(page)).toBeFocused();
  await redo(page).click();
  await redo(page).click();
  await expect(panel(page)).toContainText("Scenes: 2");
  await expect(redo(page)).toBeDisabled();
});

test("the keys undo and redo, whichever view is open, and the view stays", async ({ page }) => {
  await addTwoScenes(page);
  await page.getByRole("tab", { name: "Trial notes" }).click();
  for (const [keys, scenes] of [
    ["ControlOrMeta+z", 1],
    ["ControlOrMeta+z", 0],
    ["ControlOrMeta+Shift+z", 1],
    ["ControlOrMeta+y", 2],
  ] as const) {
    await page.keyboard.press(keys);
    await expect(page.getByRole("tabpanel", { name: "Trial notes" })).toContainText(
      `${scenes} scenes`,
    );
  }
});

test("in a field, the keys act on the typing and leave the rest of the story", async ({ page }) => {
  await addTwoScenes(page);
  await page.clock.runFor(1000);
  await title(page).pressSequentially("Ball");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(title(page)).not.toHaveValue("Ball");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ControlOrMeta+z");
  await expect(title(page)).toHaveValue("");
  await expect(panel(page)).toContainText("Scenes: 2");
});

test("a word typed without a pause is undone at once", async ({ page }) => {
  await title(page).pressSequentially("The Ball", { delay: 20 });
  await undo(page).click();
  await expect(title(page)).toHaveValue("");
  await redo(page).click();
  await expect(title(page)).toHaveValue("The Ball");
});
