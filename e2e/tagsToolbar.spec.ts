import { chip, choice, filterBy, filters } from "./filters.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseChapters, chapterChooser } from "./chapterBar.ts";
import { expectCan, openBlank } from "./open.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";

const tag = (id: string, name: string, type: Tag["type"]): Tag => ({
  ...{ id, name, type, icon: "", description: "", otherNames: [], notes: "", color: null },
});
const story = (): Story => ({
  ...example(),
  tags: [tag("t1", "Mara", "character"), tag("t2", "The mill", "location")],
});

function colorOf(name: string) {
  const label = LABELS.colors.find((each) => each.name === name);
  if (!label) throw new Error(`There is no label ${name}`);
  return label.color;
}

const search = (page: Page) => page.getByRole("searchbox", { name: "Search tags" });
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
    [search(page), filters(page), newTag(page)].map((each) => each.boundingBox()),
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
  for (const next of [filters(page), newTag(page)]) {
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
  await filterBy(page, "Type", "Theme, 0 tags");
  // The one that is selected stays until another is, so this leaves only what was asked for.
  await search(page).fill("zz");
  await expect(page.getByText("No tag matches.")).toBeVisible();
  await expect(page.getByText("No tags yet.")).toHaveCount(0);
  await expectAccessible(page);
  await button(page, "Clear search and filters").press("Enter");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");
  await expect(chip(page, "Type: Theme")).toHaveCount(0);
  await expect(filters(page)).toHaveText(/^Filters ▾$/);
  await expect(tags(page)).toHaveCount(2);
  await expectSaid(page, "All 2 tags show.");
});

/** Mara and Rook are characters, and blue as their type is. So is the mill, by a colour of its own. */
const many = (): Story => ({
  ...example(),
  tags: [
    tag("t1", "Mara", "character"),
    tag("t2", "Rook", "character"),
    { ...tag("t3", "Mirel", "character"), color: colorOf("Red") },
    { ...tag("t4", "The mill", "location"), color: colorOf("Blue") },
    tag("t5", "The pier", "location"),
  ],
});

test("a type, a colour and a search all have to match, and each goes by itself", async ({
  page,
}) => {
  await openScenes(page, many());
  await view(page, "Tags").click();
  await filters(page).focus();
  await page.keyboard.press("Enter");
  await expect(choice(page, "Type", "All types")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(choice(page, "Type", "Character, 3 tags")).toBeChecked();
  await expectSaid(page, "3 of 5 tags match.");
  // The list stays open, and the other group is the next stop.
  await page.keyboard.press("Tab");
  await expect(choice(page, "Colour", "All colours")).toBeFocused();
  await choice(page, "Colour", "Blue, 3 tags").check();
  await expect(tags(page)).toHaveText([/Mara/, /Rook/]);
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one"]);
  await page.keyboard.press("Escape");
  await expect(filters(page)).toBeFocused();
  await expect(filters(page)).toHaveText(/^Filters \(2\) ▾$/);
  await search(page).fill("ro");
  await expect(tags(page)).toHaveText([/Rook/]);
  await expectAccessible(page);

  await chip(page, "Type: Character").press("Enter");
  await expect(chip(page, "Colour: Blue")).toBeFocused();
  await expect(search(page)).toHaveValue("ro");
  await search(page).fill("");
  await expect(tags(page)).toHaveText([/The mill/, /Mara/, /Rook/]);
  await chip(page, "Colour: Blue").press("Enter");
  await expect(filters(page)).toBeFocused();
  await expect(filters(page)).toHaveText(/^Filters ▾$/);
  await expectSaid(page, "All 5 tags show.");
  await expect(tags(page)).toHaveCount(5);
  await expectCan(page, "Undo", false);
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
  await filters(library).click();
  await choice(page, "Type", "Location, 1 tag").check();
  await page.keyboard.press("Escape");
  await expect(filters(library)).toBeFocused();
  await expect(library.locator("li button[data-tag]")).toHaveText([/The mill/]);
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
    for (const each of [search(page), filters(page), newTag(page)]) {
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

  test("both filters are chosen and taken off with a finger", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openScenes(page, many());
    await view(page, "Tags").tap();
    await filters(page).tap();
    await choice(page, "Type", "Character, 3 tags").tap();
    await choice(page, "Colour", "Red, 1 tag").tap();
    await expectAccessible(page, ["landmark-one-main", "page-has-heading-one"]);
    await page.keyboard.press("Escape");
    await expect(tags(page)).toHaveText([/Mirel/]);
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await chip(page, "Colour: Red").tap();
    await expect(tags(page)).toHaveCount(3);
    await chip(page, "Type: Character").tap();
    await expect(tags(page)).toHaveCount(5);
  });
});
