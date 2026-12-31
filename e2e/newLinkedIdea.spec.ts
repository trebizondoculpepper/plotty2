import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { expectCan } from "./open.ts";
import { openScenes } from "./scenes.ts";

const dialog = (page: Page) => page.getByRole("dialog");
const title = (page: Page) => dialog(page).getByRole("textbox", { name: "Title" });
const notes = (page: Page) => dialog(page).getByRole("textbox", { name: "Notes (optional)" });
const item = (page: Page) => page.getByRole("menuitem", { name: "New linked idea…" });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const cards = (page: Page) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name: /Who saw her/ });

test("a scene gets an idea with the keys, which is one step for Undo", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await row(page, "Snow").click({ position: { x: 4, y: 26 } });
  await row(page, "Snow").focus();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.type("New");
  await expect(item(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveAccessibleName("New idea for “Snow”");
  await expect(title(page)).toBeFocused();
  await expectAccessible(page);

  // Spaces are no title, and nothing is lost by trying.
  await page.keyboard.type("  ");
  await page.keyboard.press("Tab");
  await page.keyboard.type("The cat did.");
  await button(page, "Save").press("Enter");
  await expect(title(page)).toBeFocused();
  await expect(notes(page)).toHaveValue("The cat did.");
  await title(page).fill("Who saw her?");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expectSaid(page, "Idea “Who saw her?” added to Ideas and linked to “Snow”.");
  await expect(row(page, "Snow")).toBeFocused();
  await expect(row(page, "Snow")).toHaveAttribute("aria-selected", "true");

  await page.keyboard.press("ControlOrMeta+z");
  await expectCan(page, "Undo", false);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await page.clock.runFor(1000);
  await expectAutosaved(page);
  await page.reload();
  await view(page, "Ideas");
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Who saw her?");
  await expect(cards(page)).toContainText("The cat did.");
});

test("a chapter gets one too, and a cancelled one changes nothing", async ({ page }) => {
  await openScenes(page);
  await chooseForChapter(page, "Storm", "New linked idea…");
  await expect(dialog(page)).toHaveAccessibleName("New idea for “Storm”");
  await title(page).fill("Who saw her?");
  // A click outside doesn't throw away what was typed.
  await page.mouse.click(5, 300);
  await expect(title(page)).toHaveValue("Who saw her?");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await expectCan(page, "Undo", false);

  await chooseForChapter(page, "Storm", "New linked idea…");
  await expect(title(page)).toHaveValue("");
  await title(page).fill("Who saw her?");
  await button(page, "Save").click();
  await expectSaid(page, "Idea “Who saw her?” added to Ideas and linked to “Storm”.");
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await view(page, "Ideas");
  await expect(cards(page)).toHaveCount(1);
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
  await title(page).fill("Who saw her?");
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
    await title(page).fill("Who saw her?");
    await button(page, "Save").tap();
    await expectSaid(page, "Idea “Who saw her?” added to Ideas and linked to “Arrival”.");
  });
});
