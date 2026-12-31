import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { chooseDestination } from "./destinations.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

// "Move to…" in the menu of a scene, with chapters in the book and outside it.

const window = (page: Page) => page.getByRole("dialog", { name: /^Move / });
const chosen = (page: Page) =>
  window(page).getByRole("listbox", { name: "Chapter" }).getByRole("option", { selected: true });
const places = (page: Page, group: string) =>
  window(page).getByRole("group", { name: group, exact: true }).getByRole("option");
const column = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`^${name} \\(`) });

/** The book has Cut as its second and fifth chapter, and so has what is outside it, once. */
function story(): Story {
  const plain = example();
  const [arrival, storm, home] = plain.chapters;
  const chapter = { color: null, notes: "" };
  return {
    ...plain,
    chapters: [
      { ...arrival, color: "#c0392b" },
      { ...chapter, id: "ccut2", title: "Cut" },
      ...[storm, home],
      { ...chapter, id: "ccut5", title: "Cut" },
    ],
    unplacedChapters: [
      { ...chapter, id: "clater", title: "Later" },
      { ...chapter, id: "cout", title: "Cut", color: "#2980b9" },
    ],
  };
}

async function openMoveTo(page: Page, item = "Move to…") {
  await page.keyboard.press("Shift+F10");
  await page.getByRole("menuitem", { name: item, exact: true }).focus();
  await page.keyboard.press("Enter");
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1300, height: 900 } });

  test("each chapter has its colour and title, and a repeated title its place", async ({
    page,
  }) => {
    await openScenes(page, story());
    await page.getByRole("row", { name: "Ash" }).focus();
    await openMoveTo(page);
    await expect(chosen(page)).toHaveAccessibleName("Arrival");
    await expect(places(page, "In the book")).toHaveText([
      ...["Arrival✓", "Cut (2)", "Storm", "Home", "Cut (5)"],
    ]);
    await expect(places(page, "Unplaced")).toHaveText(["Unplaced", "Later", "Cut"]);
    await expect(places(page, "Unplaced").last()).toHaveAccessibleName("Unplaced: Cut");
    const color = (group: string, name: string) =>
      places(page, group)
        .and(page.getByRole("option", { name, exact: true }))
        .locator("[data-square]")
        .evaluate((dot) => getComputedStyle(dot).getPropertyValue("--own"));
    expect(await color("In the book", "Arrival")).toBe("#c0392b");
    expect(await color("In the book", "Cut (2)")).toBe("");
    expect(await color("Unplaced", "Unplaced: Cut")).toBe("#2980b9");

    await page.keyboard.press("Escape");
    await expect(window(page)).toHaveCount(0);

    // The places are those that the chapters have now.
    await page.getByRole("button", { name: "Storm (1)" }).focus();
    await page.keyboard.press("ControlOrMeta+ArrowLeft");
    await expectSaid(page, "Storm moved: chapter 2 of 5.");
    await page.getByRole("row", { name: "Ash" }).focus();
    await openMoveTo(page);
    await expect(places(page, "In the book")).toHaveText([
      ...["Arrival✓", "Storm", "Cut (3)", "Home", "Cut (5)"],
    ]);
  });

  test("several scenes go to one of two chapters with the same title, with keys alone", async ({
    page,
  }) => {
    await page.clock.install();
    await openScenes(page, story());
    await page.getByRole("button", { name: "Detail", exact: true }).press("Enter");
    await page.getByRole("button", { name: "List", exact: true }).press("Enter");
    const line = (name: string) => page.getByRole("option", { name, exact: true });
    await line("Ash").click();
    await page.keyboard.press("Shift+ArrowRight");
    await openMoveTo(page, "Move 2 scenes to…");
    await expect(chosen(page)).toBeFocused();
    await page.keyboard.press("End");
    await expect(places(page, "Unplaced").last()).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowDown");
    await expect(chosen(page)).toBeFocused();
    await expect(chosen(page)).toHaveAccessibleName("Cut (2)");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expectSaid(page, "2 scenes moved.");
    await expect(line("Ash")).toHaveCount(1);
    await expect(line("Ash")).toHaveAccessibleDescription("1 of 2 in Cut, chapter 2");
    await expect(line("Snow")).toHaveAccessibleDescription("2 of 2 in Cut, chapter 2");
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(line("Ash")).toHaveAccessibleDescription("1 of 2 in Arrival");
    await expectCan(page, "Undo", false);
  });

  test("a scene goes to a chapter outside the book, and out of every chapter", async ({ page }) => {
    await openScenes(page, story());
    await page.getByRole("row", { name: "Rose" }).focus();
    await openMoveTo(page);
    await chooseDestination(window(page), "Unplaced: Cut");
    await window(page).getByRole("button", { name: "Move", exact: true }).press("Enter");
    await expectSaid(page, "Rose moved: 1 of 1 in the unplaced Cut.");
    await openMoveTo(page);
    // The list opens at where the scene is.
    await expect(chosen(page)).toHaveAccessibleName("Unplaced: Cut");
    await expect(chosen(page)).toBeFocused();
    await expect(chosen(page)).toBeInViewport({ ratio: 1 });
    await chooseDestination(window(page), "Unplaced");
    await window(page).getByRole("button", { name: "Move", exact: true }).press("Enter");
    await expect(column(page, "Unplaced").getByRole("row", { name: "Rose" })).toBeFocused();
  });

  test("the list can be read in every skin", async ({ page }) => {
    test.slow();
    await openScenes(page, story());
    for (const skin of SKIN_NAMES) {
      // oxlint-disable no-await-in-loop -- one skin after the other
      await choose(page, skin);
      await page.getByRole("row", { name: "Ash" }).focus();
      await openMoveTo(page);
      await expect(places(page, "Unplaced")).toHaveCount(3);
      await expectAccessible(page);
      await page.keyboard.press("Escape");
      await expect(window(page)).toHaveCount(0);
      // oxlint-enable no-await-in-loop
    }
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a finger reaches every chapter in the list", async ({ page }) => {
    await openScenes(page, story());
    await page
      .getByRole("row", { name: "Ash" })
      .click({ button: "right", position: { x: 4, y: 40 } });
    await page.getByRole("menuitem", { name: "Move to…" }).tap();
    const last = places(page, "Unplaced").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    if (process.env.PICS) await page.screenshot({ path: `${process.env.PICS}/580-320.png` });
    await last.tap();
    await expect(chosen(page)).toHaveAccessibleName("Unplaced: Cut");
    await window(page).getByRole("button", { name: "Move", exact: true }).tap();
    await expectSaid(page, "Ash moved: 1 of 1 in the unplaced Cut.");
  });
});
