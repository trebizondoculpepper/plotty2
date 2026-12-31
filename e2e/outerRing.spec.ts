import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseChapters } from "./chapterBar.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const TRACK = 500;
const ADD = "Add unplaced scene here";

const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const unplaced = (page: Page) =>
  page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option");
const inspector = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const item = (page: Page) => page.getByRole("menuitem", { name: ADD });

async function openWheel(page: Page, story = example()) {
  await page.clock.install();
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.evaluate(() => scrollTo(0, 0));
}

/** A point of the outer ring, by its angle from the top of the window. */
async function on(page: Page, angle: number) {
  const box = await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + TRACK * unit * Math.sin(radians),
    box.y + box.height / 2 - TRACK * unit * Math.cos(radians),
  ] as const;
}

/** Which scene is drawn at an angle. */
async function expectAt(page: Page, angle: number, title: string) {
  const [x, y] = await on(page, angle);
  const found = () =>
    page.evaluate(
      ([left, top]) => {
        // Its grip can lie over it.
        const part = document.elementFromPoint(left, top)?.closest<SVGElement>("[data-scene]");
        const option = `[role="option"][data-scene="${part?.dataset.scene}"]`;
        return document.querySelector(option)?.getAttribute("aria-label") ?? "";
      },
      [x, y],
    );
  await expect.poll(found).toBe(title);
}

async function name(page: Page, title: string) {
  await expect(inspector(page).getByRole("textbox", { name: "Title" })).toHaveValue("New Card");
  await inspector(page).getByRole("textbox", { name: "Title" }).fill(title);
  await page.clock.runFor(1000);
  await page.keyboard.press("Escape");
  await expect(inspector(page)).toHaveCount(0);
}

test("a scene is made at any point of the outer ring, and stays there", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await openWheel(page);
  const unplacedTo = (angle: string) =>
    page.getByRole("slider", { name: "Rotate Unplaced" }).fill(angle);
  // Snow is in the middle of its part at 174 degrees, so everything turns by 186.
  await scene(page, "Snow").click();
  await page.getByRole("button", { name: "Scene to the top: Snow" }).click();
  await unplacedTo("186");
  await expectAt(page, 193, "Fog");
  await expectAt(page, 207, "Mist");

  await page.mouse.click(...(await on(page, 120)));
  await expect(unplaced(page)).toHaveCount(2);
  await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
  await page.mouse.dblclick(...(await on(page, 120)));
  await name(page, "Four");
  await expect(scene(page, "Four")).toBeFocused();
  await page.mouse.click(...(await on(page, 270)), { button: "right" });
  await expectAccessible(page);
  await item(page).click();
  await name(page, "Nine");
  const places = async () => {
    await expectAt(page, 120, "Four");
    await expectAt(page, 193, "Fog");
    await expectAt(page, 207, "Mist");
    await expectAt(page, 270, "Nine");
  };
  await places();

  // They turn, and stay with one chapter chosen.
  await scene(page, "Ash").click();
  await page.getByRole("button", { name: "Scene to the top: Ash" }).click();
  await unplacedTo("302");
  await expectAt(page, 236, "Four");
  await expectAt(page, 26, "Nine");
  await chooseChapters(page, "Storm");
  await expectAt(page, 236, "Four");
  await expect(unplaced(page)).toHaveCount(4);
  await chooseChapters(page, "Storm");

  // They come back from the browser, turned as they were.
  await expectAutosaved(page);
  await page.reload();
  await expect(unplaced(page)).toHaveCount(4);
  await page.evaluate(() => scrollTo(0, 0));
  await expectAt(page, 236, "Four");
  await expectAt(page, 26, "Nine");
  await page.getByRole("button", { name: "Reset Story", exact: true }).click();
  await expectAt(page, 236, "Four");
  await page.getByRole("button", { name: "Reset Unplaced", exact: true }).click();
  await expectAt(page, 294, "Four");
  await expectAt(page, 84, "Nine");
  await expectAt(page, 7, "Fog");

  // Beside another, that one makes room, and the gap stays when the new one goes.
  await scene(page, "Nine").click({ button: "right" });
  await item(page).click();
  await name(page, "Ten");
  await expectAt(page, 84, "Ten");
  await expectAt(page, 98, "Nine");
  await scene(page, "Ten").click();
  await page.keyboard.press("Delete");
  await expectAt(page, 98, "Nine");
  await expectAt(page, 84, "");
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expectAt(page, 84, "Ten");
  // Making it and naming it were quick enough to be one step.
  await chooseInMenu(page, "Undo");
  await expectAt(page, 84, "Nine");
  await expect(unplaced(page)).toHaveCount(4);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 800 }, hasTouch: true, isMobile: true });

  test("the menus make one on an empty ring, and beside any scene", async ({ page }) => {
    await openWheel(page, { ...example(), scenes: [] });
    await page.mouse.click(...(await on(page, 120)), { button: "right" });
    await item(page).tap();
    await name(page, "First");
    await expectAt(page, 120, "First");
    // Its grip is over the middle of it.
    await scene(page, "First").click({ button: "right", force: true });
    await item(page).tap();
    await name(page, "Second");
    await expectAt(page, 120, "Second");
    await expect(unplaced(page)).toHaveCount(2);
    await expectAccessible(page);
  });
});
