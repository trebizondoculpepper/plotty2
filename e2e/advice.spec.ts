import { expect, test, type Page } from "@playwright/test";
import { chooseGuide } from "../src/model/guide.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { chooseGuidance, concepts, stages } from "./guidance.ts";
import {
  chooseIn,
  expectOn,
  expectOptions,
  inspectorNamed,
  inspectorTab,
  optionsOf,
} from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";

const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const advice = (page: Page) => inspectorNamed(page, /^Guidance: /);
const counterplay = (page: Page) => concepts(page).getByRole("button", { name: "Counterplay" });

async function openWheel(page: Page) {
  await openScenes(page, chooseGuide(example(), "freytags-pyramid"));
  await view(page, "Wheel").click();
}

test("advice stands beside the Wheel, moves, and goes along to Text", async ({ page }) => {
  await openWheel(page);
  await counterplay(page).press("Enter");
  await expect(advice(page)).toHaveAccessibleName("Guidance: Freytag’s Pyramid — Counterplay");
  await expect(advice(page)).toBeFocused();
  await expectAccessible(page);

  // The Wheel can be used meanwhile, and another word changes what the one window says.
  await page.locator('[role="option"]').filter({ hasText: "Ash" }).first().click();
  await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(1);
  await stages(page).getByRole("button", { name: "Climax", exact: true }).click();
  await expect(advice(page)).toHaveCount(1);
  await expect(advice(page)).toHaveAccessibleName(/ — Climax$/);
  await counterplay(page).locator("text").click();

  const options = optionsOf(page, "Guidance");
  await expectOptions(options, [
    "Dock left",
    "Dock right",
    "Float",
    "Keep across tabs",
    "Collapse",
  ]);
  for (const to of ["Dock left", "Float"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await chooseIn(options, to);
    // oxlint-disable-next-line no-await-in-loop
    await expect(options).toBeFocused();
    // oxlint-disable-next-line no-await-in-loop
    await expect(advice(page)).toHaveAccessibleName(/ — Counterplay$/);
  }
  await expect(advice(page)).not.toHaveAttribute("data-dock");
  await chooseIn(options, "Keep across tabs");
  await expectOn(options, "Keep across tabs", true);
  await view(page, "Text").click();
  await expect(advice(page)).toHaveAccessibleName(/ — Counterplay$/);

  // Its own buttons keep the focus, and what it says is read.
  await button(page, "Next concept").press("Enter");
  await expect(button(page, "Next concept")).toBeFocused();
  await expect(advice(page).locator("[aria-live] h3")).toBeVisible();
  await expect(advice(page)).not.toHaveAccessibleName(/ — Counterplay$/);
  await button(page, "Close Guidance").press("Enter");
  await expect(advice(page)).toHaveCount(0);
  await expect(view(page, "Text")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+Z");
  await view(page, "Wheel").click();
  await expect(stages(page)).toBeVisible();
});

test("Escape hides the hint of the word with the focus first, and then closes the advice", async ({
  page,
}) => {
  await openWheel(page);
  await counterplay(page).press("Enter");
  await counterplay(page).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("[data-hint]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-hint]")).toHaveCount(0);
  await expect(advice(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(advice(page)).toHaveCount(0);
  await expect(counterplay(page)).toBeFocused();
});

test("advice goes with its guide, also by Undo and Redo, and with the story", async ({ page }) => {
  await openWheel(page);
  await chooseGuidance(page, "Three-act structure");
  await stages(page).getByRole("button").first().press("Enter");
  await expect(advice(page)).toHaveAccessibleName(/Three-act structure/);
  await page.keyboard.press("ControlOrMeta+Z");
  await expect(advice(page)).toHaveCount(0);
  await expect(view(page, "Wheel")).toBeFocused();
  await counterplay(page).press("Enter");
  await expect(advice(page)).toBeVisible();
  await chooseInMenu(page, "Redo");
  await expect(advice(page)).toHaveCount(0);
  await stages(page).getByRole("button").first().press("Enter");
  await chooseGuidance(page, "Off");
  await expect(advice(page)).toHaveCount(0);
});

test("reading advice is no change", async ({ page }) => {
  await openWheel(page);
  await counterplay(page).press("Enter");
  await button(page, "Previous concept").click();
  await button(page, "Go to the stages").click();
  await button(page, "Close Guidance").click();
  await expectInFile(page, true);
});

test("its tab in a dock with others says “Guidance”", async ({ page }) => {
  await openWheel(page);
  await counterplay(page).press("Enter");
  await chooseIn(optionsOf(page, "Guidance"), "Keep across tabs");
  await view(page, "Scenes").click();
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await inspectorTab(page, "right", "Guidance").click();
  await expect(advice(page)).toBeVisible();
  await expectAccessible(page);
});

test("where only one Inspector may be open, advice takes its place, after changes are asked about", async ({
  page,
}) => {
  await openWheel(page);
  await chooseInMenu(page, "System settings");
  await page.getByRole("switch", { name: "Allow several Inspectors" }).click();
  await page.keyboard.press("Escape");
  await view(page, "Scenes").click();
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  const chapter = inspectorNamed(page, /^Chapter Inspector/);
  await chapter.getByRole("textbox", { name: "Title" }).fill("The storm");
  await chooseIn(optionsOf(page, "Chapter Inspector"), "Keep across tabs");
  await view(page, "Wheel").click();
  await counterplay(page).press("Enter");
  const asks = page.getByRole("dialog", { name: "Some changes aren’t saved" });
  await expect(asks).toContainText("before it shows “Guidance”?");
  await asks.getByRole("button", { name: "Save changes" }).click();
  await expect(advice(page)).toBeVisible();
  await expect(chapter).toHaveCount(0);
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true });

  test("advice stands below the page, and the Wheel stays above it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openWheel(page);
    await stages(page).getByRole("button", { name: "Climax", exact: true }).tap();
    await expect(advice(page)).toHaveAttribute("data-dock", "bottom");
    await button(page, "Next stage").tap();
    await expect(advice(page)).not.toHaveAccessibleName(/ — Climax$/);
    // With any dock at the bottom the buttons of the Wheel lie over its gear until the page is scrolled.
    await expectAccessible(page, ["target-size"]);
    for (const own of await advice(page).getByRole("button").all()) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      expect((await own.boundingBox())?.height).toBeGreaterThanOrEqual(24);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await button(page, "Close Guidance").tap();
    await expect(advice(page)).toHaveCount(0);
  });
});
