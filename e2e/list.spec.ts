import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { drag, example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const group = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`${name} \\(`) });
const editorTitle = (page: Page) =>
  page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" });

async function expectRows(page: Page, name: string, ...titles: string[]) {
  await expect(group(page, name).locator("h2")).toContainText(`${name} (${titles.length})`);
  const rows = group(page, name).getByRole("option");
  await expect(rows).toHaveCount(titles.length);
  for (const [i, each] of titles.entries()) await expect(rows.nth(i)).toHaveAccessibleName(each);
}

async function openList(page: Page, story?: Story) {
  await openScenes(page, story);
  await button(page, "Detail").click();
  await button(page, "List").click();
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.clock.install();
    await openList(page);
  });

  test("each scene is a line under its chapter, in the order of the board", async ({ page }) => {
    await expect(button(page, "List")).toBeFocused();
    await expectRows(page, "Arrival", "Ash", "Snow");
    await expectRows(page, "Storm", "Rose");
    await expectRows(page, "Home");
    await expectRows(page, "Unplaced", "Fog", "Mist");
    await expect(row(page, "Rose")).toHaveText(/Rose\s*Storm$/);
    await expect(row(page, "Fog")).toHaveText(/Fog\s*Unplaced$/);
    expect((await row(page, "Ash").boundingBox())?.height).toBeLessThan(40);
    await expectAccessible(page);

    await button(page, "Overview").click();
    await expect(page.getByRole("row")).toHaveCount(5);
    const names = await page
      .getByRole("row")
      .evaluateAll((rows) => rows.map((each) => each.ariaLabel));
    expect(names).toEqual(["Ash", "Snow", "Rose", "Fog", "Mist"]);
    // It comes back as the list that it was.
    await button(page, "Detail").click();
    await expect(row(page, "Ash")).toBeVisible();
  });

  test("scenes are selected, moved and deleted with the keys", async ({ page }) => {
    await row(page, "Ash").click();
    await page.keyboard.press("Shift+ArrowDown");
    await expect(row(page, "Snow")).toBeFocused();
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await expectRows(page, "Arrival");
    await expectRows(page, "Storm", "Rose", "Ash", "Snow");
    await page.clock.runFor(1000);

    // Both go, and Undo brings both back to their places.
    await page.keyboard.press("Delete");
    await expectRows(page, "Storm", "Rose");
    await expect(row(page, "Fog")).toBeFocused();
    await page.getByText("Deleted 2 scenes.").getByRole("button", { name: "Undo" }).click();
    await expectRows(page, "Storm", "Rose", "Ash", "Snow");

    // The keys pass over what is folded.
    await group(page, "Storm").locator("h2").getByRole("button").click();
    await row(page, "Fog").click();
    await page.keyboard.press("ArrowUp");
    await expect(row(page, "Fog")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(editorTitle(page)).toHaveValue("Fog");
  });

  test("a line has the menu of a scene, and a double click opens it", async ({ page }) => {
    await row(page, "Rose").click({ button: "right" });
    await page.getByRole("menuitem", { name: "Unplace" }).click();
    await expectRows(page, "Unplaced", "Fog", "Mist", "Rose");
    await row(page, "Mist").dblclick();
    await expect(editorTitle(page)).toHaveValue("Mist");
  });

  test("lines are dragged as a whole, and a folded chapter takes them", async ({ page }) => {
    await row(page, "Fog").click();
    await row(page, "Mist").click({ modifiers: ["ControlOrMeta"] });
    await drag(page, row(page, "Mist"), row(page, "Snow"), 0.5, 0.2);
    await expectRows(page, "Arrival", "Ash", "Fog", "Mist", "Snow");
    await expect(group(page, "Unplaced")).toContainText("No unplaced scenes.");
    const storm = group(page, "Storm").locator("h2").getByRole("button");
    await storm.click();
    await drag(page, row(page, "Ash"), storm);
    await expect(storm).toContainText("Storm (2)");
    await expect(storm).toHaveAttribute("aria-expanded", "false");
    await expectRows(page, "Arrival", "Fog", "Mist", "Snow");
  });

  test("a new scene is named in the Scene Inspector", async ({ page }) => {
    await button(page, "+ New Card").click();
    await expectRows(page, "Unplaced", "Fog", "Mist", "New Card");
    await expect(row(page, "New Card")).toHaveAttribute("aria-selected", "true");
    await expect(editorTitle(page)).toHaveValue("New Card");
  });
});

test("it says when there is nothing to show", async ({ page }) => {
  await openScenes(page, { ...example(), scenes: [] });
  await button(page, "Detail").click();
  await expect(page.getByText("No scenes to show.")).toHaveCount(0);
  await button(page, "List").click();
  await expect(page.getByText("No scenes to show.")).toBeVisible();
});

test("it opens at the scene that was last clicked", async ({ page }) => {
  const story = example();
  const [first] = story.scenes;
  const many = Array.from({ length: 80 }, (_, i) => ({
    ...first,
    id: `m${i}`,
    title: `Mill ${i}`,
  }));
  await openList(page, { ...story, scenes: many });
  await expect(row(page, "Mill 70")).not.toBeInViewport();
  await row(page, "Mill 70").click();
  await button(page, "Cards").click();
  await expect(page.getByRole("article", { name: "Mill 70", exact: true })).toBeInViewport();
  await button(page, "List").click();
  await expect(row(page, "Mill 70")).toBeInViewport({ ratio: 0.9 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("lines fit, and are selected by touch", async ({ page }) => {
    const story = example();
    const [ash, ...rest] = story.scenes;
    const title = "She packs the glass shoes and leaves without telling anyone where she goes";
    await openList(page, { ...story, scenes: [{ ...ash, title }, ...rest] });
    await row(page, "Snow").tap();
    await expect(row(page, "Snow")).toHaveAttribute("aria-selected", "true");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false);
    await expectAccessible(page);
    await button(page, "Show only unplaced").tap();
    await expect(row(page, "Snow")).toHaveCount(0);
    await expectRows(page, "Unplaced", "Fog", "Mist");
  });
});
