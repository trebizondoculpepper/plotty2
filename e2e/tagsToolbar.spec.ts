import { expect, test, type Page } from "@playwright/test";
import type { Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseChapters, chapterChooser } from "./chapterBar.ts";
import { openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";

const tag = (id: string, name: string, type: Tag["type"]): Tag => ({
  ...{ id, name, type, icon: "", description: "", otherNames: [], notes: "", color: null },
});
const story = (): Story => ({
  ...example(),
  tags: [tag("t1", "Mara", "character"), tag("t2", "The mill", "location")],
});

const search = (page: Page) => page.getByRole("searchbox", { name: "Search tags" });
const ofType = (page: Page) => page.getByRole("combobox", { name: "Type", exact: true });
const colors = (page: Page) => button(page, "Filter by colour, tags");
const newTag = (page: Page) => button(page, "+ New tag");
const tags = (page: Page) => page.locator("li button[data-tag]");

test("only the tools for tags stand above them, and the other views have theirs again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await openScenes(page, story());
  await page.getByRole("row", { name: "Rose", exact: true }).click();
  await chooseChapters(page, "Storm");
  await button(page, "Jotter").click();
  const jotter = page.getByRole("region", { name: "Jotter" });
  await expect(jotter).toBeVisible();

  await view(page, "Tags").click();
  await expect(chapterChooser(page)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "This view" })).toHaveCount(0);
  await expect(page.getByText("This view shows the whole story")).toHaveCount(0);
  await expect(page.getByText("Double-click a tag")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: "Tag library" })).toBeAttached();
  // What was open stays open.
  await expect(jotter).toBeVisible();
  await button(page, "Close Jotter").click();
  await expect(jotter).toHaveCount(0);
  await expectAccessible(page);

  // All in one row, and the tags begin right below it.
  const boxes = await Promise.all(
    [search(page), ofType(page), colors(page), newTag(page)].map((each) => each.boundingBox()),
  );
  expect(new Set(boxes.map((box) => box?.y)).size).toBe(1);
  const top = await page.getByRole("heading", { name: "Location" }).boundingBox();
  expect(top?.y).toBeLessThan(130);

  await view(page, "Scenes").click();
  await expect(chapterChooser(page)).toContainText("Storm");
  await expect(page.getByRole("region", { name: "This view" })).toContainText("Rose");
});

test("with the keys, from the search to a new tag, and out of a search without results", async ({
  page,
}) => {
  await openScenes(page, story());
  await view(page, "Tags").click();
  await search(page).focus();
  for (const next of [ofType(page), colors(page), newTag(page)]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.keyboard.press("Tab");
    // oxlint-disable-next-line no-await-in-loop
    await expect(next).toBeFocused();
  }
  await page.keyboard.press("Enter");
  const field = page.getByRole("textbox", { name: "Name of the new tag" });
  await expect(field).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(newTag(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.type("mara");
  await page.keyboard.press("Enter");
  await expectSaid(page, "There is already a tag “Mara”.");
  await expect(tags(page)).toHaveCount(2);
  await expect(button(page, "Open the tag Mara")).toBeVisible();

  await search(page).fill("M");
  await ofType(page).selectOption({ label: "Theme (0)" });
  // The one that is selected stays until another is, so this leaves only what was asked for.
  await search(page).fill("zz");
  await expect(page.getByText("No tag matches.")).toBeVisible();
  await expect(page.getByText("No tags yet.")).toHaveCount(0);
  await expectAccessible(page);
  await button(page, "Clear search and filters").press("Enter");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");
  await expect(ofType(page)).toHaveValue("");
  await expect(tags(page)).toHaveCount(2);
  await expectSaid(page, "All 2 tags show.");
});

test("a story without tags asks for the first one", async ({ page }) => {
  await openScenes(page);
  await view(page, "Tags").click();
  await expect(page.getByText("No tags yet. Add one with + New tag.")).toBeVisible();
  await expect(button(page, "Clear search and filters")).toHaveCount(0);
  await expectAccessible(page);
});

test("the library over another view has the same row, its heading, and says what it covers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  await openScenes(page, story());
  await chooseChapters(page, "Storm");
  await button(page, "Library…").click();
  const library = page.getByRole("dialog", { name: "Tag library" });
  await expect(library.getByText("This view shows the whole story")).toBeVisible();
  await expect(library.getByRole("heading", { name: "Tag library" }).first()).toBeVisible();
  await library.getByRole("searchbox", { name: "Search tags" }).fill("zz");
  await library.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(library.locator("li button[data-tag]")).toHaveCount(2);
  await expectAccessible(page);
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true });

  test("everything in the row is in reach, and a tag is made and opened", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openBlank(page);
    await view(page, "Tags").tap();
    for (const each of [search(page), ofType(page), colors(page), newTag(page)]) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      await expect(each).toBeInViewport({ ratio: 1 });
    }
    await newTag(page).tap();
    await page.keyboard.type("Fog");
    await page.keyboard.press("Enter");
    await button(page, "Open the tag Fog").tap();
    await expect(page.getByRole("region", { name: /^Tag Inspector/ })).toBeVisible();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
