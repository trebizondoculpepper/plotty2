import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { chooseChapters } from "./chapterBar.ts";
import { chooseInMenu } from "./open.ts";
import { drag, example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const group = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const column = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`^${name} \\(`) });
const heading = (page: Page, name: string) => column(page, name).getByRole("heading");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** The columns of the book, and of what is outside it. */
async function expectColumns(page: Page, book: readonly string[], outside: readonly string[]) {
  await expect(group(page, "In the book").getByRole("heading")).toHaveText(book);
  await expect(group(page, "Unplaced").getByRole("heading")).toHaveText(outside);
}

/** The example, with Pumpkin in the unplaced Cut, and Later, which is empty. */
function story(): Story {
  const plain = example();
  const chapter = { color: null, notes: "" };
  const like = { ...plain.scenes[0], chapter: "ccut" };
  return {
    ...plain,
    unplacedChapters: [
      { ...chapter, id: "ccut", title: "Cut" },
      { ...chapter, id: "clater", title: "Later" },
    ],
    scenes: [
      ...plain.scenes,
      { ...like, id: "spumpkin", title: "Pumpkin" },
      { ...like, id: "smouse", title: "Mouse" },
    ],
  };
}

/** Arrival with Ash, and nothing else. */
function lone(): Story {
  const { chapters, scenes, ...rest } = example();
  return { ...rest, chapters: chapters.slice(0, 1), scenes: scenes.slice(0, 1) };
}

const BOOK = ["Arrival (2)", "Storm (1)", "Home (0)"];
const OUTSIDE = ["Cut (2)", "Later (0)", "Unplaced (2)"];

test.describe("with room for all columns", () => {
  test.use({ viewport: { width: 1900, height: 900 } });

  test("the book is at the left edge, and what is outside it at the right", async ({ page }) => {
    await openScenes(page, story());
    await expectColumns(page, BOOK, OUTSIDE);
    const [board, book, outside, last] = await Promise.all(
      [
        page.locator("[data-only]"),
        group(page, "In the book"),
        group(page, "Unplaced"),
        column(page, "Unplaced"),
      ].map((each) => each.boundingBox()),
    );
    if (!board || !book || !outside || !last) throw new Error("Not on the page");
    expect(book.x - board.x).toBeLessThan(10);
    expect(board.x + board.width - (outside.x + outside.width)).toBeLessThan(10);
    expect(outside.x - (book.x + book.width)).toBeGreaterThan(50);
    expect(outside.x + outside.width - (last.x + last.width)).toBeLessThan(10);
    await expectAccessible(page);
  });

  test("a chapter is dragged out of the book and back, with its scenes, each in one step", async ({
    page,
  }) => {
    await page.clock.install();
    await openScenes(page, story());
    await drag(page, heading(page, "Storm"), column(page, "Later"), 0.2);
    await expectColumns(
      page,
      ["Arrival (2)", "Home (0)"],
      ["Cut (2)", "Storm (1)", "Later (0)", "Unplaced (2)"],
    );
    await expectSaid(page, "Storm moved: unplaced chapter 2 of 3.");
    await expect(heading(page, "Storm").getByRole("button")).toBeFocused();
    await expect(column(page, "Storm").getByRole("row")).toHaveAccessibleName("Rose");

    await page.clock.runFor(1000);
    await drag(page, heading(page, "Cut"), column(page, "Arrival"), 0.8);
    const both = ["Arrival (2)", "Cut (2)", "Home (0)"];
    await expectColumns(page, both, ["Storm (1)", "Later (0)", "Unplaced (2)"]);
    await expectSaid(page, "Cut moved: chapter 2 of 3.");
    await expect(column(page, "Cut").getByRole("row").first()).toHaveAccessibleName("Pumpkin");
    await expect(column(page, "Cut").getByRole("row").last()).toHaveAccessibleName("Mouse");

    // On the scenes without a chapter it leaves the book as well, and stays one.
    await page.clock.runFor(1000);
    await drag(page, heading(page, "Arrival"), column(page, "Unplaced"));
    await expectColumns(
      page,
      ["Cut (2)", "Home (0)"],
      ["Storm (1)", "Later (0)", "Arrival (2)", "Unplaced (2)"],
    );

    await chooseInMenu(page, "Undo");
    await expectColumns(page, both, ["Storm (1)", "Later (0)", "Unplaced (2)"]);
    await chooseInMenu(page, "Undo");
    await chooseInMenu(page, "Undo");
    await expectColumns(page, BOOK, OUTSIDE);
  });

  test("a chapter that is alone is dragged too, and its only scene goes by itself", async ({
    page,
  }) => {
    await openScenes(page, lone());
    // Both columns are there, although one is empty, and nothing was made for it.
    await expectColumns(page, ["Arrival (1)"], ["Unplaced (0)"]);
    await drag(
      page,
      column(page, "Arrival").getByRole("row").getByTitle("Drag to move"),
      column(page, "Unplaced"),
    );
    await expectColumns(page, ["Arrival (0)"], ["Unplaced (1)"]);
    await expect(column(page, "Arrival")).toContainText("No cards");
    await chooseInMenu(page, "Undo");
    await expectColumns(page, ["Arrival (1)"], ["Unplaced (0)"]);

    await drag(page, heading(page, "Arrival"), column(page, "Unplaced"));
    await expectColumns(page, ["Chapter 1 (0)"], ["Arrival (1)", "Unplaced (0)"]);
    await expect(heading(page, "Arrival").getByRole("button")).toBeFocused();
    await chooseInMenu(page, "Undo");
    await expectColumns(page, ["Arrival (1)"], ["Unplaced (0)"]);
  });

  test("with keys: within a group, to the other one, folded, and split", async ({ page }) => {
    await openScenes(page, story());
    await heading(page, "Cut").getByRole("button").focus();
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await expectColumns(page, BOOK, ["Later (0)", "Cut (2)", "Unplaced (2)"]);
    await expectSaid(page, "Cut moved: unplaced chapter 2 of 2.");
    await expect(heading(page, "Cut").getByRole("button")).toBeFocused();
    // It stays in its group.
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await expectColumns(page, BOOK, ["Later (0)", "Cut (2)", "Unplaced (2)"]);
    await page.keyboard.press("Enter");
    await expect(column(page, "Cut").getByRole("row")).toHaveCount(0);
    await page.keyboard.press("Enter");

    await page.keyboard.press("Shift+F10");
    await page.keyboard.type("Move t");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Move “Cut”" });
    await dialog.getByRole("combobox", { name: "Where" }).selectOption("In the book");
    await dialog.getByRole("combobox", { name: "Position" }).selectOption("After 1. Arrival");
    await dialog.getByRole("button", { name: "Move", exact: true }).press("Enter");
    await expectColumns(
      page,
      ["Arrival (2)", "Cut (2)", "Storm (1)", "Home (0)"],
      ["Later (0)", "Unplaced (2)"],
    );
    await expect(heading(page, "Cut").getByRole("button")).toBeFocused();
    // Undo and Redo take it from one group to the other, and the focus goes along.
    await page.keyboard.press("ControlOrMeta+z");
    await expect(group(page, "Unplaced").getByRole("heading")).toHaveCount(3);
    await expect(heading(page, "Cut").getByRole("button")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(group(page, "Unplaced").getByRole("heading")).toHaveCount(2);
    await expect(heading(page, "Cut").getByRole("button")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(group(page, "Unplaced").getByRole("heading")).toHaveCount(3);

    const mouse = page.getByRole("row", { name: "Mouse", exact: true });
    await mouse.focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Split here" }).press("Enter");
    await expect(column(page, "New chapter").getByRole("row")).toHaveAccessibleName("Mouse");
    await expect(group(page, "Unplaced").getByRole("heading")).toHaveCount(4);
    await expect(page.getByText(/^New chapter made: unplaced chapter \d of 3\.$/)).toBeAttached();
  });

  test("with some chapters chosen, one that comes into the book shows, and the unplaced ones always do", async ({
    page,
  }) => {
    await openScenes(page, story());
    await chooseChapters(page, "Storm");
    await expectColumns(page, ["Storm (1)"], OUTSIDE);
    await drag(page, heading(page, "Cut"), column(page, "Storm"), 0.2);
    await expectColumns(page, ["Cut (2)", "Storm (1)"], ["Later (0)", "Unplaced (2)"]);
    // Once all that were chosen are outside, the rest of the book shows.
    await drag(page, heading(page, "Storm"), column(page, "Unplaced"));
    await drag(page, heading(page, "Cut"), column(page, "Unplaced"));
    await expectColumns(
      page,
      ["Arrival (2)", "Home (0)"],
      ["Later (0)", "Storm (1)", "Cut (2)", "Unplaced (2)"],
    );
  });
});

test("the groups scroll sideways together, and each column down by itself", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  const long = story();
  const [ash] = long.scenes;
  const more = Array.from({ length: 20 }, (_, i) => ({ ...ash, id: `s${i}`, title: `Ash ${i}` }));
  await openScenes(page, { ...long, scenes: [...long.scenes, ...more] });
  await expect(column(page, "Arrival")).toBeInViewport({ ratio: 0.9 });
  await expect(column(page, "Cut")).not.toBeInViewport();
  const last = page.getByRole("row", { name: "Ash 19", exact: true });
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(heading(page, "Arrival")).toBeInViewport();

  const jump = page.getByRole("combobox", { name: "Jump to..." });
  await button(page, "Collapse all").click();
  await expect(column(page, "Cut").getByRole("row")).toHaveCount(0);
  await jump.selectOption("Unplaced: Cut");
  await expect(column(page, "Cut")).toBeInViewport({ ratio: 0.9 });
  await expect(column(page, "Cut").getByRole("row")).toHaveCount(2);
  await button(page, "Expand all").click();
  await jump.selectOption("Unplaced");
  await expect(column(page, "Unplaced")).toBeInViewport({ ratio: 0.9 });
  await expect(column(page, "Arrival")).not.toBeInViewport();
});

test("both groups can be read in every skin, and at 320 pixels", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1900, height: 800 });
  await openScenes(page, story());
  for (const skin of SKIN_NAMES) {
    /* oxlint-disable no-await-in-loop -- one skin after the other */
    await choose(page, skin);
    await expectAccessible(page);
    /* oxlint-enable no-await-in-loop */
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("combobox", { name: "Jump to..." }).selectOption("Unplaced: Cut");
  await expect(heading(page, "Cut")).toBeInViewport({ ratio: 1 });
  await expect(button(page, "Menu of Cut")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
});
