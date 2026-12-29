import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const example = (page: Page) =>
  screen(page)
    .getByRole("group", { name: "Example story" })
    .getByRole("radio", { name: "Cinderella", exact: true });
const contents = (page: Page) =>
  screen(page).getByRole("region", { name: "What Cinderella begins with" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const chapter = (page: Page, name: RegExp) => page.getByRole("region", { name });
const saved = (page: Page) =>
  expect(page.getByRole("region", { name: "Story", exact: true })).toContainText(
    /autosaved \d\d:\d\d/,
  );

test("the example says what is in it, and opens with scenes and tags", async ({ page }) => {
  await page.goto("./");
  await screen(page).getByRole("radio", { name: "Completely blank" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(example(page)).toBeFocused();
  await expect(example(page)).toBeChecked();
  await expect(contents(page).getByRole("heading")).toHaveText([
    ...["Household", "The Ball", "Aftermath", "Unplaced", "Tags"],
  ]);
  await expect(contents(page).getByRole("listitem")).toHaveCount(44);
  await expectAccessible(page);
  await button(page, "Create story").press("Enter");

  await expect(screen(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("Cinderella");
  await view(page, "Scenes").click();
  await expect(chapter(page, /^Household \(/).getByRole("row")).toHaveCount(11);
  await expect(chapter(page, /^The Ball \(/).getByRole("row")).toHaveCount(17);
  await expect(chapter(page, /^Aftermath \(/).getByRole("row")).toHaveCount(13);
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /Glass slipper 4$/ })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "tagged Glass slipper" })).toContainText(
    "4 of 44 shown",
  );
});

test("changes stay in one copy, which comes back, and the next one is fresh", async ({ page }) => {
  await openBlank(page);
  await title(page).fill("Mine");
  await closeAutosaveNews(page);
  await chooseInMenu(page, "New story");
  await expect(screen(page)).toContainText("has changes that aren’t saved to a file");
  await example(page).check();
  await button(page, "Cancel").click();
  await expect(title(page)).toHaveValue("Mine");
  await expect(button(page, "Menu")).toBeFocused();

  await chooseInMenu(page, "New story");
  await screen(page).getByRole("textbox", { name: "Name of the story" }).fill("My Cinders");
  await example(page).check();
  await button(page, "Create story").click();
  await expect(title(page)).toHaveValue("My Cinders");
  await button(page, "Undo").click();
  await expect(title(page)).toHaveValue("Mine");
  await button(page, "Redo").click();

  await view(page, "Scenes").click();
  await page.getByRole("row", { name: "Cinders scrubs the floors", exact: true }).press("Enter");
  const scene = page.getByRole("textbox", { name: "Title", exact: true });
  await scene.fill("Cinders sings");
  await scene.press("Enter");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toBeVisible();
  await saved(page);
  await page.reload();
  await expect(title(page)).toHaveValue("My Cinders");
  await view(page, "Scenes").click();
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toBeVisible();

  await chooseInMenu(page, "New story");
  await example(page).check();
  await button(page, "Create story").click();
  await expect(title(page)).toHaveValue("Cinderella");
  await view(page, "Scenes").click();
  await expect(
    page.getByRole("row", { name: "Cinders scrubs the floors", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("row", { name: "Cinders sings", exact: true })).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a finger opens the example", async ({ page }) => {
    await page.goto("./");
    await example(page).tap();
    await expect(contents(page)).toBeVisible();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await button(page, "Create story").tap();
    await expect(title(page)).toHaveValue("Cinderella");
  });
});
