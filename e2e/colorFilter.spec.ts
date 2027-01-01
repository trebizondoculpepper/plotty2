import { chip, filterBy as byFilter } from "./filters.ts";
import { chapterBar, chapterChooser, chapterList, closeChapterList } from "./chapterBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { openAllNotes } from "./search.ts";
import type { Color, Idea, Story, Tag } from "../src/model/story.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { isFaded } from "./fading.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu, expectCan } from "./open.ts";

const button = (within: Page | Locator, name: string | RegExp) =>
  within.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const said = (page: Page, words: string) => page.getByRole("status").filter({ hasText: words });

/** While a list is open, the page behind it is hidden from screen readers. */
const BEHIND = ["landmark-one-main", "page-has-heading-one"];

const RED = colorOf("Red");
const TEAL = colorOf("Teal");

function colorOf(name: string): Color {
  const found = LABELS.colors.find((each) => each.name === name);
  if (!found) throw new Error(`There is no label ${name}`);
  return found.color;
}

/** Ash is red. Snow only has the tag Mara, which is red. */
function colored(): Story {
  const story = example();
  const idea = (id: string, text: string, color: Color | null, more: Partial<Idea>): Idea => ({
    ...{ id, text, type: "event", x: 0, y: 0, where: "board", reason: "", color },
    ...{ drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
    ...more,
  });
  const tag = (id: string, name: string, color: Color): Tag => ({
    ...{ id, type: "character", name, color, icon: "", description: "", otherNames: [], notes: "" },
  });
  return {
    ...story,
    chapters: story.chapters.map((chapter) =>
      chapter.id === "carrival" ? { ...chapter, color: TEAL } : chapter,
    ),
    tags: [tag("tmara", "Mara", RED), tag("tfay", "Fay", "#d6e4f7")],
    ideas: [
      idea("ia", "Too soon?", RED, { passages: [{ id: "ia", scene: "sash", words: "grey" }] }),
      idea("ib", "Too late?", null, {
        x: 240,
        passages: [{ id: "ib", scene: "sash", words: "dawn" }],
      }),
      idea("ic", "A resolved one", TEAL, { where: "retired" }),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      color: scene.id === "sash" ? RED : null,
      precis:
        scene.id === "sash"
          ? '<p>A <mark data-n="ia">grey</mark> <mark data-n="ib">dawn</mark></p>'
          : "",
      tags: scene.id === "ssnow" ? [{ tag: "tmara", intensity: 1, role: "" }] : [],
    })),
  };
}

/** Chooses a colour with the keyboard, in the list that a filter opens. */
async function filterBy(page: Page, within: Page | Locator, things: string, choice: string) {
  const filter = within.getByRole("button", { name: /^Filter by colour/ }).and(
    // All of them end with what they filter.
    within.locator(`[aria-label$=", ${things}"]`),
  );
  await filter.press("Enter");
  const list = page.getByRole("dialog", { name: `Colours of the ${things}` });
  await button(list, choice).press("Enter");
  await expect(list).toHaveCount(0);
  await expect(filter).toBeFocused();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openScenes(page, colored());
});

test("only the scenes that the author made red match, in every view", async ({ page }) => {
  await button(page, "Filter by colour, scenes").click();
  const list = page.getByRole("dialog", { name: "Colours of the scenes" });
  await expect(list.locator("[aria-pressed]")).toHaveText(["✓All colours", "Red, 1"]);
  await expectAccessible(page, BEHIND);
  await page.keyboard.press("Escape");
  await filterBy(page, page, "scenes", "Red, 1");
  await expect(
    said(page, "Filtering: scenes coloured Red — 1 of 5 shown, others dimmed"),
  ).toBeVisible();
  expect(await isFaded(row(page, "Ash"))).toBe(false);
  for (const other of ["Snow", "Rose", "Fog", "Mist"]) {
    // The rows are looked at one by one.
    // oxlint-disable-next-line no-await-in-loop
    expect(await isFaded(row(page, other))).toBe(true);
  }
  await row(page, "Snow").click({ position: { x: 100, y: 4 } });
  await expect(row(page, "Snow")).toHaveAttribute("aria-selected", "true");

  await view(page, "Wheel").click();
  await expect(
    said(page, "Colour filter: scenes coloured Red (1 of 5); others dimmed"),
  ).toBeVisible();
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(4);
  await button(page, "Clear filter").press("Enter");
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(0);
  await expect(view(page, "Wheel")).toBeFocused();
  await expect(said(page, "Nothing is filtered now.")).toHaveCount(1);
});

test("a colour and a tag filter together, and follow what changes", async ({ page }) => {
  await filterBy(page, page, "scenes", "Red, 1");
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /^Mara 1/ })
    .click();
  await expect(
    said(page, "Filtering: scenes tagged Mara and coloured Red — 0 of 5 shown"),
  ).toBeVisible();
  await row(page, "Snow").press("Shift+F10");
  await page.getByRole("menuitem", { name: /^Change colour:/ }).click();
  await page.getByRole("menuitemradio", { name: "Red", exact: true }).click();
  await expect(said(page, "coloured Red — 1 of 5 shown")).toBeVisible();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(said(page, "coloured Red — 0 of 5 shown")).toBeVisible();
  // The filter was no change to the story.
  await expectCan(page, "Redo", true);
  await button(page, "Clear filter").click();
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(0);
  await expect(view(page, "Scenes")).toBeFocused();
  await expectCan(page, "Redo", true);
});

test("chapters fade in their list, and their scenes don’t", async ({ page }) => {
  await filterBy(page, chapterBar(page), "chapters", "Teal, 1");
  await expect(said(page, "1 of 3 chapters coloured Teal, others dimmed")).toBeVisible();
  await chapterChooser(page).click();
  const faded = chapterList(page).locator('[data-dimmed="true"]');
  await expect(faded).toHaveText([/Storm/, /Home/]);
  await expectAccessible(page);
  await closeChapterList(page);
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(0);
  await expectAccessible(page);
  await button(page, "Clear filters").click();
  await chapterChooser(page).click();
  await expect(faded).toHaveCount(0);
});

test("ideas fade on the board and beside it", async ({ page }) => {
  await view(page, "Ideas").click();
  await filterBy(page, page, "ideas", "Red, 1");
  await expect(said(page, "1 of 3 ideas coloured Red, others dimmed")).toBeVisible();
  await expect(page.locator('main [data-dimmed="true"]')).toHaveText([
    /Too late/,
    /A resolved one/,
  ]);
  await filterBy(page, page, "ideas", "Teal, 1");
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(2);
  // It is there again after another view.
  await view(page, "Scenes").click();
  await view(page, "Ideas").click();
  await expect(said(page, "1 of 3 ideas coloured Teal")).toBeVisible();
  await filterBy(page, page, "ideas", "All colours");
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(0);
});

test("the library and All notes leave out what has another colour", async ({ page }) => {
  await view(page, "Tags").click();
  const tags = page.locator("main button[data-tag]");
  await expect(tags).toHaveCount(3);
  await byFilter(page, "Colour", "Red, 1 tag");
  await expect(chip(page, "Colour: Red")).toBeVisible();
  await expect(tags).toHaveText([/New tag/, /Mara/]);
  await page.getByRole("searchbox", { name: "Search tags" }).fill("Fay");
  await expect(page.getByText("No tag matches.")).toBeVisible();

  await openAllNotes(page);
  const dialog = page.getByRole("dialog", { name: /^All notes/ });
  const notes = dialog.getByRole("list", { name: "Notes" }).getByRole("listitem");
  await expect(notes).toHaveCount(2);
  await filterBy(page, dialog, "notes", "Red, 1");
  await expect(notes).toHaveText([/Too soon/]);
  await button(dialog, "Filter by colour: Red, notes").click();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expectAccessible(page);
  await dialog.getByRole("textbox", { name: "Search notes" }).fill("late");
  await expect(dialog.getByText("No notes match.")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger filters at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await button(page, "Filter by colour, scenes").tap();
    await expectAccessible(page, BEHIND);
    await button(page, "Red, 1").tap();
    await expect(said(page, "scenes coloured Red")).toBeVisible();
    await expect(button(page, "Filter by colour: Red, scenes")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
