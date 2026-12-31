import { chooseForChapter } from "./chapterMenu.ts";
import { chooseChapters } from "./chapterBar.ts";
import { chooseLayout, chooseOption, gear } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { drag, openScenes } from "./scenes.ts";
import { swipe } from "./touch.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const chapter = (page: Page, name: string) =>
  page.getByRole("tabpanel").getByRole("region", { name, exact: true });
const wheel = (page: Page, name: string) => page.getByRole("group", { name: `Wheel of ${name}` });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const grip = (page: Page, name: string) => scene(page, name).getByTitle("Drag to move");
const unplaced = (page: Page) =>
  page.getByRole("listbox", { name: "Unplaced scenes" }).getByRole("option");

async function expectScenes(page: Page, name: string, ...titles: string[]) {
  const scenes = wheel(page, name).getByRole("option");
  await expect(scenes).toHaveCount(titles.length);
  for (const [i, title] of titles.entries()) {
    await expect(scenes.nth(i)).toHaveAccessibleName(title);
  }
}

async function open(page: Page) {
  await page.clock.install();
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseLayout(page, "By chapter");
  await page.clock.runFor(1000);
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 1100 });
    await open(page);
  });

  test("each chapter has a wheel of its own scenes, and the unplaced ones have none", async ({
    page,
  }) => {
    await expectScenes(page, "Arrival", "Ash", "Snow");
    await expectScenes(page, "Storm", "Rose");
    await expectScenes(page, "Home");
    await expect(chapter(page, "Arrival")).toContainText("2 scenes");
    await expect(chapter(page, "Home")).toContainText("0 scenes");
    await expect(wheel(page, "Home")).toContainText("No scenes yet");
    await expect(unplaced(page)).toHaveText([/Fog/, /Mist/]);
    const heading = page.getByRole("heading", { name: /^Unplaced/ });
    // It is where it was in the book.
    const place = await gear(page).boundingBox();
    await chooseLayout(page, "Book");
    expect(await gear(page).boundingBox()).toEqual(place);
    await chooseLayout(page, "By chapter");
    await expect(heading).toHaveCSS("font-size", "18px");
    await expect(heading).toHaveCSS("margin-top", "0px");
    // Half of the circle each.
    const [ash, snow] = [
      await scene(page, "Ash").boundingBox(),
      await scene(page, "Snow").boundingBox(),
    ];
    expect(ash?.width).toBeCloseTo(snow?.width ?? 0, 0);
    expect(ash?.height).toBeCloseTo(snow?.height ?? 0, 0);
    await expectAccessible(page);

    // The chapter bar chooses among them.
    await chooseChapters(page, "Storm");
    await expect(wheel(page, "Arrival")).toHaveCount(0);
    await expectScenes(page, "Storm", "Rose");

    await chooseLayout(page, "Book");
    await expect(page.getByRole("group", { name: "Wheel", exact: true })).toBeVisible();
    await expect(wheel(page, "Storm")).toHaveCount(0);
  });

  test("the rim of a wheel turns that one alone", async ({ page }) => {
    const angle = (name: string) => page.getByRole("slider", { name: `Rotate ${name}` });
    const box = await wheel(page, "Arrival").boundingBox();
    if (!box) throw new Error("There is no wheel");
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const radius = (box.width / 2) * 0.94;
    await page.mouse.move(x, y - radius);
    await page.mouse.down();
    await page.mouse.move(x + radius, y, { steps: 5 });
    await page.mouse.move(x, y + radius, { steps: 5 });
    await page.mouse.up();
    await expect(angle("Arrival")).toHaveValue("180");
    await expect(angle("Arrival")).toHaveAttribute("aria-valuetext", /^180°, .+ at the top$/);
    await expect(angle("Storm")).toHaveValue("0");
    await expectScenes(page, "Arrival", "Ash", "Snow");
    await button(page, "Reset Arrival").click();
    await expect(angle("Arrival")).toHaveValue("0");
  });

  test("an unplaced scene is dropped into a chapter, at the nearest edge", async ({ page }) => {
    await drag(page, grip(page, "Fog"), wheel(page, "Home"));
    await expectScenes(page, "Home", "Fog");
    await page.clock.runFor(1000);
    // Ash is the right half of its wheel: a drop low on the right is nearest to where it ends.
    await drag(page, grip(page, "Mist"), wheel(page, "Arrival"), 0.7, 0.8);
    await expectScenes(page, "Arrival", "Ash", "Mist", "Snow");
    await expect(unplaced(page)).toHaveCount(0);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expectScenes(page, "Arrival", "Ash", "Snow");
    await expect(unplaced(page)).toHaveText([/Mist/]);
    // From ring to ring nothing moves.
    await drag(page, scene(page, "Rose"), wheel(page, "Arrival"));
    await expectScenes(page, "Storm", "Rose");
    await expectScenes(page, "Arrival", "Ash", "Snow");
  });

  test("one wheel turns, and its drops turn with it", async ({ page }) => {
    const path = (name: string) => scene(page, name).locator("path").getAttribute("d");
    const [ash, rose] = [await path("Ash"), await path("Rose")];
    await page.getByRole("slider", { name: "Rotate Arrival" }).fill("180");
    expect(await path("Ash")).not.toBe(ash);
    expect(await path("Rose")).toBe(rose);
    await expect(button(page, "Reset Storm")).toBeDisabled();
    // Now Snow is the right half, from the top down.
    await drag(page, grip(page, "Fog"), wheel(page, "Arrival"), 0.7, 0.2);
    await expectScenes(page, "Arrival", "Ash", "Fog", "Snow");
    await button(page, "Reset Arrival").click();
    await expect(button(page, "Reset Arrival")).toBeDisabled();
  });

  test("the inspector of a chapter opens on its wheel", async ({ page }) => {
    const title = page
      .getByRole("region", { name: /^Chapter Inspector/ })
      .getByRole("textbox", { name: "Title" });
    await chapter(page, "Storm").getByRole("heading").dblclick();
    await title.fill("Flood");
    await page.keyboard.press("Enter");
    await expect(chapter(page, "Flood").getByRole("heading")).toHaveText("Flood");
    await chooseForChapter(page, "Flood", "Chapter Inspector");
    await expect(title).toHaveValue("Flood");
    await page.keyboard.press("Escape");
    await expect(button(page, "Menu of Flood")).toBeFocused();
  });

  test("the keys work on what was selected last, and each way in opens that scene", async ({
    page,
  }) => {
    // It is the whole ring, with nothing in its middle.
    await scene(page, "Rose").click({ position: { x: 30, y: 150 } });
    await expect(scene(page, "Rose")).toHaveAttribute("aria-selected", "true");
    await scene(page, "Ash").click();
    await page.keyboard.press("ArrowRight");
    await expect(scene(page, "Snow")).toBeFocused();
    await page.keyboard.press("Delete");
    await expectScenes(page, "Arrival", "Ash");
    await expectScenes(page, "Storm", "Rose");
    await scene(page, "Ash").click({ position: { x: 30, y: 150 } });
    await page.keyboard.press("u");
    await expectScenes(page, "Arrival");
    await expect(unplaced(page).filter({ hasText: "Ash" })).toBeFocused();
    await page.keyboard.press("Enter");
    const inspector = page.getByRole("region", { name: "Scene Inspector" });
    const title = inspector.getByRole("textbox", { name: "Title" });
    await expect(title).toHaveValue("Ash");
    await page.keyboard.press("Escape");
    await scene(page, "Rose").dblclick({ position: { x: 30, y: 150 } });
    await expect(title).toHaveValue("Rose");
    await page.keyboard.press("Escape");
    await unplaced(page).filter({ hasText: "Ash" }).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Scene Inspector", exact: true }).click();
    await expect(title).toHaveValue("Ash");
    await page.keyboard.press("Escape");
    await expect(unplaced(page).filter({ hasText: "Ash" })).toBeFocused();
  });

  test("the gear shares its row with the unplaced scenes", async ({ page }) => {
    const heading = page.getByRole("heading", { name: /^Unplaced/ });
    for (const width of [1300, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const [own, beside, below] = [
        await gear(page).boundingBox(),
        await heading.boundingBox(),
        await wheel(page, "Arrival").boundingBox(),
      ];
      if (!own || !beside || !below) throw new Error("Not on the page");
      expect(beside.x + beside.width).toBeLessThanOrEqual(own.x);
      // At the right end of the view, which has the same edge on both sides.
      expect(width - own.x - own.width).toBeCloseTo(beside.x, 0);
      expect(beside.y).toBeLessThan(own.y + own.height);
      expect(below.y).toBeGreaterThan(own.y + own.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });

  test("in one line only the wheels scroll sideways", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    const top = async (name: string) => (await wheel(page, name).boundingBox())?.y;
    expect(await top("Home")).not.toBe(await top("Arrival"));
    await chooseOption(page, "Arrangement", "Continuum");
    expect(await top("Home")).toBe(await top("Arrival"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(800);
    await expectAccessible(page);
  });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 1000 } });

  test("a finger places a scene by its grip", async ({ page }) => {
    await open(page);
    await expectAccessible(page);
    await scene(page, "Fog").evaluate((element) => element.scrollIntoView({ block: "center" }));
    const [from, to] = [
      await grip(page, "Fog").boundingBox(),
      await wheel(page, "Arrival").boundingBox(),
    ];
    if (!from || !to) throw new Error("Not on the page");
    await swipe(
      page,
      [from.x + from.width / 2, from.y + from.height / 2],
      [to.x + to.width * 0.3, to.y + to.height * 0.2],
    );
    await expectScenes(page, "Arrival", "Ash", "Snow", "Fog");
  });
});
