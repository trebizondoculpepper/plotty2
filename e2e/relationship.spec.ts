import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { chooseActs } from "./chapterBar.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { inspectorNamed } from "./inspector.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const CREATE = "Create narrative relationship…";
const PLACE = "It is in Ideas too, without a place on the board.";

const dialog = (page: Page) => page.getByRole("dialog", { name: "New narrative relationship" });
const words = (page: Page) =>
  dialog(page).getByRole("textbox", { name: "How are they connected?", exact: true });
const connected = (page: Page) =>
  dialog(page).getByRole("region", { name: "Connected" }).getByRole("listitem");
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const unplaced = (page: Page) => page.getByRole("region", { name: /^Unplaced ideas/ });
const ideas = (within: Locator) => within.getByRole("region", { name: "Linked ideas" });
const band = (page: Page, name: string) =>
  page.locator("[role=option][data-band]").filter({ hasText: name });
const inDialog = (page: Page, name: string) =>
  page.getByRole("dialog").last().getByRole("button", { name, exact: true });

/** Selects Rose and then Ash, which has Snow between, as the second one would come first. */
async function selectTwo(page: Page) {
  const at = { position: { x: 4, y: 26 } };
  await row(page, "Rose").click(at);
  await row(page, "Ash").click({ ...at, modifiers: ["ControlOrMeta"] });
}

/** Chooses one more in the window that is open over this one. */
async function link(page: Page, name: string) {
  await inDialog(page, "Link to scene or chapter…").press("Enter");
  await expect(page.getByRole("textbox", { name: "Find a scene or chapter" })).toBeFocused();
  await page.getByRole("radio", { name, exact: true }).press("Space");
  await inDialog(page, "Link").press("Enter");
}

test("two scenes and a chapter get one idea with the keys, in one step for Undo", async ({
  page,
}) => {
  await openScenes(page);
  await selectTwo(page);
  await page.keyboard.press("Shift+F10");
  await page.keyboard.type("Create");
  await expect(item(page, CREATE)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(words(page)).toBeFocused();
  await expect(words(page)).toHaveAccessibleDescription(/One may cause the other/);
  // In the order of the story. Which one was selected first says nothing.
  await expect(connected(page)).toHaveText(["Scene: Ash", "Scene: Rose"]);
  await expect(button(page, "Narrative Relationship Kind")).toBeVisible();
  await expectAccessible(page);

  // Without words nothing is made, and nothing that was chosen is lost.
  await link(page, "Chapter: Storm");
  await expectSaid(page, "Chapter: Storm added.");
  await expect(inDialog(page, "Link to scene or chapter…")).toBeFocused();
  await expect(connected(page)).toHaveText(["Chapter: StormTake out", "Scene: Ash", "Scene: Rose"]);
  await link(page, "Scene: Snow");
  await inDialog(page, "Save").press("Enter");
  await expect(dialog(page).getByRole("alert")).toHaveText("Say how they are connected first.");
  await expect(words(page)).toBeFocused();
  await expectAccessible(page);

  await inDialog(page, "Take out Scene: Snow").press("Enter");
  await expectSaid(page, "Scene: Snow taken out.");
  await expect(connected(page)).toHaveCount(3);
  await words(page).focus();
  await page.keyboard.type("The ash hides the rose");
  await expect(dialog(page).getByRole("alert")).toHaveCount(0);
  await tabTo(page, inDialog(page, "Save"));
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expectSaid(page, `Idea added, and linked to 2 scenes and 1 chapter. ${PLACE}`);
  await expect(row(page, "Ash")).toBeFocused();
  await expect(page.getByRole("row", { selected: true })).toHaveCount(2);

  await page.keyboard.press("ControlOrMeta+z");
  await expectCan(page, "Undo", false);
  await view(page, "Ideas");
  await expect(unplaced(page)).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(unplaced(page).getByRole("listitem")).toHaveCount(1);
  await expect(unplaced(page)).toContainText("Narrative Relationship");
  // The links go along when a scene moves.
  await view(page, "Scenes");
  await row(page, "Rose").click({ position: { x: 4, y: 26 }, button: "right" });
  await item(page, "Unplace").click();
  await expect(page.getByRole("region", { name: /^Unplaced/ }).getByText("Rose")).toBeVisible();
  await expectAutosaved(page);
  await page.reload();

  // The same idea from each end.
  await view(page, "Scenes");
  await row(page, "Rose").dblclick({ position: { x: 4, y: 26 } });
  const rose = inspectorNamed(page, /^Scene Inspector/);
  await expect(ideas(rose)).toContainText("Narrative Relationship");
  await ideas(rose).getByRole("button", { name: /^Open/ }).click();
  const idea = inspectorNamed(page, /^Idea Inspector/);
  for (const name of ["Chapter: Storm", "Scene: Ash", "Scene: Rose"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(idea.getByRole("button", { name, exact: true })).toBeVisible();
  }
  await idea.getByRole("textbox", { name: "Words" }).fill("The rose grows from the ash");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  const storm = inspectorNamed(page, /^Chapter Inspector/);
  await expect(ideas(storm)).toContainText("The rose grows from the ash");
});

test("chapters on the wheel are connected with a click, and a cancelled one leaves nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 1100 });
  await openScenes(page);
  await view(page, "Wheel");
  await band(page, "Arrival").locator("text").first().click();
  await band(page, "Home")
    .locator("text")
    .first()
    .click({ modifiers: ["ControlOrMeta"] });
  await button(page, "Chapter actions").click();
  await item(page, CREATE).click();
  await expect(connected(page)).toHaveText(["Chapter: Arrival", "Chapter: Home"]);
  await words(page).fill("They mirror each other");
  // A click outside doesn't throw away what was typed.
  await page.mouse.click(5, 300);
  await expect(words(page)).toHaveText("They mirror each other");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(button(page, "Chapter actions")).toBeFocused();
  await expectCan(page, "Undo", false);

  await button(page, "Chapter actions").click();
  await item(page, CREATE).click();
  await expect(words(page)).toHaveText("");
  await words(page).fill("They mirror each other");
  // Another kind, which is then that of the idea.
  await button(page, "Narrative Relationship Kind").click();
  await page.getByRole("option", { name: "Theme", exact: true }).click();
  await inDialog(page, "Save").click();
  await expectSaid(page, `Idea added, and linked to 2 chapters. ${PLACE}`);
  await expect(button(page, "Chapter actions")).toBeFocused();
  await view(page, "Ideas");
  await expect(unplaced(page)).toContainText("Theme");
});

test("acts that are chosen above a view are connected from the menu of one", async ({ page }) => {
  await openScenes(page, { ...example(), kind: "play" });
  await chooseActs(page, "Arrival", "Storm");
  await chooseForChapter(page, "Storm", CREATE);
  await expect(connected(page)).toHaveText(["Act: Arrival", "Act: Storm"]);
  await expect(inDialog(page, "Link to scene or act…")).toBeVisible();
  await words(page).fill("Meanwhile");
  await inDialog(page, "Save").click();
  await expectSaid(page, `Idea added, and linked to 2 acts. ${PLACE}`);
  await expect(button(page, "Menu of Storm")).toBeFocused();
  // One alone has nothing to be connected with.
  await chooseActs(page, "Storm");
  await button(page, "Menu of Storm").click();
  await expect(item(page, "Add note…")).toBeVisible();
  await expect(item(page, CREATE)).toHaveCount(0);
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 740 } });

  test("two chapters are connected, and all of the window can be reached", async ({ page }) => {
    await openScenes(page);
    await view(page, "Wheel");
    await band(page, "Storm").locator("text").first().tap();
    await button(page, "Chapter actions").tap();
    await item(page, "Select several chapters").tap();
    await band(page, "Arrival").locator("text").first().tap();
    await button(page, "Chapter actions").tap();
    await item(page, CREATE).tap();
    await expect(connected(page)).toHaveCount(2);
    await inDialog(page, "Link to scene or chapter…").tap();
    await page.getByRole("radio", { name: "Scene: Ash" }).tap();
    await inDialog(page, "Link").tap();
    await expectAccessible(page);
    for (const name of ["Take out Scene: Ash", "Link to scene or chapter…", "Cancel", "Save"]) {
      // oxlint-disable no-await-in-loop -- one after the other
      await inDialog(page, name).scrollIntoViewIfNeeded();
      const { x, width, height } = (await inDialog(page, name).boundingBox())!;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(320);
      expect(height).toBeGreaterThanOrEqual(24);
      // oxlint-enable no-await-in-loop
    }
    await words(page).fill("Setup and payoff");
    await inDialog(page, "Save").tap();
    await expectSaid(page, `Idea added, and linked to 1 scene and 2 chapters. ${PLACE}`);
  });
});
