import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chapterChooser } from "./chapterBar.ts";
import { chip, filterChapters, filters } from "./filters.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";

const graph = (page: Page) => page.getByRole("group", { name: "Graph", exact: true });
const points = (page: Page) => graph(page).locator("[data-point]");
const point = (page: Page, scene: string) =>
  graph(page).getByRole("button", { name: new RegExp(`in ${scene}$`) });
const table = (page: Page) => page.getByRole("table", { name: "Intensity by scene" });
const title = (page: Page, name: string) =>
  table(page).getByRole("button", { name: new RegExp(`^\\d+\\. ${name}$`) });
const more = (page: Page, name: string) => button(page, `Scene actions for ${name}`);
const items = (page: Page) => page.getByRole("menuitem");
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });

/** The shoe is in every scene. */
async function open(page: Page, arrival = "Arrival") {
  const story = example();
  await openScenes(page, {
    ...story,
    chapters: story.chapters.map((one) =>
      one.title === "Arrival" ? { ...one, title: arrival } : one,
    ),
    tags: [
      {
        ...{ id: "tshoe", name: "Shoe", type: "thing", color: "#1565c0" },
        ...{ icon: "", description: "", otherNames: [], notes: "" },
      },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      tags: [{ tag: "tshoe", intensity: 1, role: "" }],
    })),
  });
  await view(page, "Intensity").click();
}

test("there is no row for chapters or for a scene, and “Filters” has the chapters for both layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 800 });
  await open(page);
  await expect(page.getByRole("region", { name: "Chapters" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "This view" })).toHaveCount(0);
  await expect(button(page, "Add a chapter")).toHaveCount(0);
  await expect(points(page)).toHaveCount(5);

  await filters(page).press("Enter");
  const list = page.getByRole("group", { name: "Chapters", exact: true });
  await expect(list.getByRole("checkbox", { name: "All chapters" })).toBeFocused();
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one"]);
  // The keys are those of the list above the other views.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await expect(list.getByRole("checkbox", { name: "Arrival" })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(filters(page)).toBeFocused();
  await expect(filters(page)).toHaveAccessibleName("Filters (1)");
  await expect(chip(page, "Chapters: Arrival")).toBeVisible();
  // The two of Arrival, and the unplaced ones.
  await expect(points(page)).toHaveCount(4);
  await expectAccessible(page);

  await button(page, "Table").click();
  await expect(table(page).getByRole("rowheader")).toHaveCount(4);
  await filterChapters(page, "Chapters", "Arrival", "Storm");
  const both = chip(page, "Chapters: 2 of 3, Arrival and Storm");
  await expect(both).toHaveText("Chapters: 2 of 3");
  await expect(table(page).getByRole("rowheader")).toHaveCount(5);

  // It is the same choice as in the other views.
  await view(page, "Scenes").click();
  await expect(chapterChooser(page)).toContainText("Chapters: 2 of 3");
  await view(page, "Intensity").click();
  await both.press("Enter");
  await expect(both).toHaveCount(0);
  await expect(filters(page)).toBeFocused();
  await expect(filters(page)).toHaveAccessibleName("Filters");
});

test("a chapter that the search finds opens the filters at it", async ({ page }) => {
  await open(page);
  await page.getByRole("combobox", { name: "Search" }).fill("Storm");
  await page
    .getByRole("option", { name: /^Storm/ })
    .first()
    .click();
  await expect(page.getByRole("checkbox", { name: "Storm", exact: true })).toBeFocused();
});

test("a scene in the table has its menu, and its title still opens it", async ({ page }) => {
  await open(page);
  await button(page, "Table").click();
  await more(page, "Rose").press("Enter");
  await expect(items(page)).toHaveText([
    "Scene Inspector",
    "Jotter",
    "Add note…",
    "Link existing idea…",
    /^Stamps/,
    /^Change colour/,
    "Move to…",
    "Get Info",
    "Unplace",
    "Delete",
  ]);
  await expectAccessible(page, ["landmark-one-main", "page-has-heading-one", "region"]);
  await page.keyboard.press("Escape");
  await expect(more(page, "Rose")).toBeFocused();
  await page.keyboard.press("Shift+F10");
  await expect(items(page).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more(page, "Rose")).toBeFocused();
  // A window that the menu opens gives the focus back there too.
  await more(page, "Rose").press("Enter");
  await item(page, "Add note…").press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(more(page, "Rose")).toBeFocused();

  // The menu key, and a right-click anywhere in the row but in a field.
  await title(page, "Rose").focus();
  await page.keyboard.press("Shift+F10");
  await item(page, "Jotter").press("Enter");
  const jotter = page.getByRole("region", { name: /^Jotter/ });
  await expect(jotter).toContainText("Rose");
  await page.keyboard.press("Escape");
  await expect(jotter).toHaveCount(0);
  await expect(title(page, "Rose")).toBeFocused();
  await table(page)
    .getByRole("row", { name: /Snow/ })
    .getByText("Arrival")
    .click({ button: "right" });
  await item(page, "Unplace").click();
  await expect(table(page).getByRole("button", { name: "Snow", exact: true })).toBeFocused();

  // Without its scene the button is gone, and the focus goes to the next one.
  await more(page, "Ash").press("Enter");
  await item(page, "Delete").press("Enter");
  await page.getByRole("menuitem", { name: "Click again to confirm" }).press("Enter");
  await expect(title(page, "Ash")).toHaveCount(0);
  await expect(title(page, "Rose")).toBeFocused();

  await title(page, "Rose").click();
  await expect(
    page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" }),
  ).toHaveValue("Rose");
});

test("the last scene with a tag can be deleted in the table, and brought back", async ({
  page,
}) => {
  await open(page);
  await button(page, "Table").click();
  for (const name of ["Ash", "Snow", "Rose", "Fog", "Mist"]) {
    await table(page)
      .getByRole("button", { name: `Scene actions for ${name}`, exact: true })
      .press("Enter");
    await item(page, "Delete").press("Enter");
    await page.getByRole("menuitem", { name: "Click again to confirm" }).press("Enter");
    await expect(page.getByText(`Deleted “${name}”.`)).toBeVisible();
  }
  await expect(page.getByText("No tags yet. Tag a scene to see it here.")).toBeVisible();
  const undo = button(page, "Undo");
  await expect(undo).toBeFocused();
  await expectAccessible(page);
  await undo.press("Enter");
  await expect(more(page, "Mist")).toBeVisible();
  await expect(table(page).locator(":focus")).toHaveCount(1);
});

test("“Scene actions” has the menu of the points that are selected, also after the table", async ({
  page,
}) => {
  await open(page);
  const actions = button(page, "Scene actions");
  await expect(actions).toHaveAttribute("aria-disabled", "true");
  await actions.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Select a point first." })).toHaveCount(
    1,
  );
  await point(page, "Ash").press("Space");
  await point(page, "Rose").press("Shift+Space");
  await button(page, "Table").click();
  await expect(actions).toHaveCount(0);
  await button(page, "Graph").click();
  await expect(point(page, "Ash")).toHaveAttribute("aria-pressed", "true");
  await actions.press("Enter");
  await expect(item(page, "Stamp 2 scenes")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(actions).toBeFocused();

  // A window that the menu opens gives the focus back to the point.
  await actions.press("Enter");
  await item(page, "Move 2 scenes to…").press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(point(page, "Ash")).toBeFocused();
  await actions.press("Enter");
  await item(page, "Untag 2 scenes").press("Enter");
  await page.getByRole("menuitem", { name: "Click again to confirm" }).press("Enter");
  await expect(points(page)).toHaveCount(3);
  await expect(points(page).and(page.locator(":focus"))).toHaveCount(1);
});

test("the chip of a chapter whose title is one long word fits in a window of 320 pixels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const long = "W".repeat(80);
  await open(page, long);
  await filters(page).press("Enter");
  await page.getByRole("checkbox", { name: long, exact: true }).press("Space");
  await page.keyboard.press("Escape");
  await expect(chip(page, `Chapters: ${long}`)).toBeVisible();
  const box = await chip(page, `Chapters: ${long}`).boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true });

  test("the filters, the menu of a row and that of a point are there for a finger", async ({
    page,
  }) => {
    await open(page);
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await filters(page).tap();
    await page.getByRole("checkbox", { name: "Arrival", exact: true }).tap();
    await page.getByRole("checkbox", { name: "Storm", exact: true }).tap();
    await page.keyboard.press("Escape");
    await expect(chip(page, "Chapters: 2 of 3, Arrival and Storm")).toBeVisible();
    await fits();
    await expectAccessible(page);
    await point(page, "Ash").tap();
    await button(page, "Scene actions").tap();
    await expect(item(page, "Jotter")).toBeVisible();
    await page.keyboard.press("Escape");
    await button(page, "Table").tap();
    await more(page, "Rose").tap();
    await item(page, "Get Info").tap();
    await expect(page.getByRole("region", { name: /^Scene info: / })).toBeVisible();
    await fits();
    await expectAccessible(page);
  });
});
