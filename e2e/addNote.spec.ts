import { expect, test, type Page } from "@playwright/test";
import { linkTag } from "../src/model/tagLinks.ts";
import { addTag } from "../src/model/tags.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { inspectorNamed } from "./inspector.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { openTag } from "./tagType.ts";

const dialog = (page: Page) => page.getByRole("dialog");
const words = (page: Page) => dialog(page).getByRole("textbox", { name: "Note", exact: true });
const item = (page: Page) => page.getByRole("menuitem", { name: "Add note…" });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const unplaced = (page: Page) => page.getByRole("region", { name: /^Unplaced ideas/ });
const said = (name: string) =>
  `Note added to “${name}”. It is in Ideas too, without a place on the board.`;

test("a scene gets a note with the keys, which is one step for Undo", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await row(page, "Snow").click({ position: { x: 4, y: 26 } });
  await row(page, "Snow").focus();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.type("Add");
  await expect(item(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveAccessibleName("Note on “Snow”");
  await expect(words(page)).toBeFocused();
  await expectAccessible(page);

  await page.keyboard.type("Who ");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("saw");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type(" her?");
  await page.keyboard.press("Enter");
  await page.keyboard.type("The cat did.");
  await button(page, "Save").press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expectSaid(page, said("Snow"));
  await expect(row(page, "Snow")).toBeFocused();
  await expect(row(page, "Snow")).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("ControlOrMeta+z");
  await expectCan(page, "Undo", false);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await page.clock.runFor(1000);
  await expectAutosaved(page);
  await page.reload();
  await view(page, "Ideas");
  await expect(unplaced(page).getByRole("listitem")).toHaveCount(1);
  await expect(unplaced(page)).toContainText("Who saw her?");
  await expect(unplaced(page)).toContainText("The cat did.");
});

test("a chapter gets one too, and a cancelled one changes nothing", async ({ page }) => {
  await openScenes(page);
  await chooseForChapter(page, "Storm", "Add note…");
  await expect(dialog(page)).toHaveAccessibleName("Note on “Storm”");
  await words(page).fill("Who saw her?");
  // A click outside doesn't throw away what was typed.
  await page.mouse.click(5, 300);
  await expect(words(page)).toHaveText("Who saw her?");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await expectCan(page, "Undo", false);

  await chooseForChapter(page, "Storm", "Add note…");
  await expect(words(page)).toHaveText("");
  // Without words there is no note.
  await words(page).fill("  ");
  await button(page, "Save").click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await expectCan(page, "Undo", false);
  await chooseForChapter(page, "Storm", "Add note…");
  await words(page).fill("Who saw her?");
  await button(page, "Save").click();
  await expectSaid(page, said("Storm"));
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await view(page, "Ideas");
  await expect(unplaced(page).getByRole("listitem")).toHaveCount(1);
});

test("a tag gets a note from its Inspector, and nothing else of it changes", async ({ page }) => {
  const mara = done(addTag(example(), "Mara", "character"));
  await openScenes(page, done(linkTag(mara.story, "sash", mara.thing.id)).story);
  await view(page, "Tags");
  await openTag(page, "Mara");
  const inspector = inspectorNamed(page, /^Tag Inspector/);
  const add = inspector.getByRole("button", { name: "Add note…" });
  await add.press("Enter");
  await expect(dialog(page)).toHaveAccessibleName("Note on “Mara”");
  await expect(words(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
  await expectCan(page, "Undo", false);

  await add.click();
  await page.keyboard.type("Who saw her?");
  await button(page, "Save").click();
  await expectSaid(page, said("Mara"));
  await expect(add).toBeFocused();
  const note = inspector.getByRole("region", { name: "On ideas" }).getByRole("listitem");
  await expect(note).toHaveText("Who saw her?");
  await expect(inspector.getByText("Scenes — 1 tagged")).toBeVisible();
  await expectAccessible(page);

  await chooseInMenu(page, "Undo");
  await expect(note).toHaveCount(0);
  await expect(inspector.getByText("Scenes — 1 tagged")).toBeVisible();
  await expectCan(page, "Undo", false);
});

test("the wheel stays turned as it was, and the page where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await openScenes(page);
  await view(page, "Wheel");
  await page.getByRole("slider", { name: "Rotate Story" }).fill("200");
  const scene = page.locator('[data-scene="srose"]').first();
  await scene.scrollIntoViewIfNeeded();
  await scene.click({ button: "right" });
  const place = () =>
    scene.evaluate((element) => {
      const { x, y } = element.getBoundingClientRect();
      return [Math.round(x), Math.round(y), Math.round(window.scrollY)];
    });
  const before = await place();
  await item(page).click();
  await words(page).fill("Who saw her?");
  await button(page, "Save").click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(scene).toBeFocused();
  expect(await place()).toEqual(before);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });

  test("the window fits, and taps are enough", async ({ page }) => {
    await openScenes(page);
    await button(page, "Menu of Arrival").tap();
    await item(page).tap();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await words(page).fill("Who saw her?");
    await button(page, "Save").tap();
    await expectSaid(page, said("Arrival"));
  });
});
