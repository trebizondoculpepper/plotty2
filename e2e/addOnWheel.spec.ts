import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const placed = (page: Page) =>
  page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option");
const unplaced = (page: Page) =>
  page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option");
const said = (page: Page, words: string) => expect(page.getByText(words)).toBeAttached();

const AT_START = "Add a scene before Ash, at the start of Arrival";
const BETWEEN = "Add a scene between Ash and Snow, in Arrival";
const END_OF_ARRIVAL = "Add a scene after Snow, at the end of Arrival";
const START_OF_STORM = "Add a scene before Rose, at the start of Storm";
const IN_HOME = "Add the first scene of Home";
const UNPLACED = "Add an unplaced scene";

async function openWheel(page: Page, story = example()) {
  await page.clock.install();
  await openScenes(page, story);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.evaluate(() => scrollTo(0, 0));
}

/** Moves the pointer to a point of the wheel, by its distance from the centre and its angle. */
async function pointAt(page: Page, radius: number, angle: number) {
  const box = await page.getByRole("group", { name: "Wheel" }).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
  await page.mouse.move(
    box.x + box.width / 2 + radius * unit * Math.sin(radians),
    box.y + box.height / 2 - radius * unit * Math.cos(radians),
  );
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1000, height: 1400 } });

  test("near a border the pointer finds a plus, which adds a scene there", async ({ page }) => {
    await openWheel(page);
    await expect(button(page, BETWEEN)).toHaveCSS("opacity", "0");
    // Ash ends at 116 degrees.
    await pointAt(page, 300, 110);
    await expect(button(page, BETWEEN)).toHaveCSS("opacity", "1");
    await expect(button(page, END_OF_ARRIVAL)).toHaveCSS("opacity", "0");
    await pointAt(page, 300, 122);
    await expect(button(page, BETWEEN)).toHaveCSS("opacity", "1");
    await button(page, BETWEEN).click();
    await expect(placed(page)).toHaveText([/Ash/, /New Card/, /Snow/, /Rose/]);
    await said(page, "New Card added: 2 of 3 in Arrival.");
    await expect(scene(page, "New Card")).toBeFocused();
    await expect(scene(page, "New Card")).toHaveAttribute("aria-selected", "true");
    await expectAccessible(page);
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(placed(page)).toHaveText([/Ash/, /Snow/, /Rose/]);
    await expect(button(page, BETWEEN)).toBeFocused();
  });

  test("where two chapters meet, each side has its own, and shows its chapter", async ({
    page,
  }) => {
    await openWheel(page);
    const landing = (chapter: string) => page.locator(`[data-landing-in="${chapter}"]`);
    await pointAt(page, 300, 226);
    await expect(button(page, START_OF_STORM)).toHaveCSS("opacity", "0");
    await button(page, END_OF_ARRIVAL).hover();
    await expect(landing("carrival")).toBeVisible();
    await expect(landing("cstorm")).toHaveCount(0);
    await pointAt(page, 300, 238);
    await button(page, START_OF_STORM).hover();
    await expect(landing("cstorm")).toBeVisible();
    await expect(landing("carrival")).toHaveCount(0);
    await button(page, START_OF_STORM).click();
    await said(page, "New Card added: 1 of 2 in Storm.");
    await expect(placed(page)).toHaveText([/Ash/, /Snow/, /New Card/, /Rose/]);
  });

  test("the keys go from place to place, also to those without scenes", async ({ page }) => {
    await openWheel(page);
    await expect(
      page.getByRole("toolbar", { name: "Add a scene" }).getByRole("button"),
    ).toHaveCount(8);
    await scene(page, "Ash").click();
    await page.keyboard.press("Tab");
    await expect(button(page, BETWEEN)).toBeFocused();
    await expect(button(page, BETWEEN)).toHaveCSS("opacity", "1");
    await page.keyboard.press("Home");
    await expect(button(page, AT_START)).toBeFocused();
    await page.keyboard.press("End");
    await expect(button(page, "Add an unplaced chapter")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(button(page, UNPLACED)).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("Enter");
    await said(page, "New Card added: 3 of 3 of the unplaced scenes.");
    await expect(unplaced(page)).toHaveText([/Fog/, /Mist/, /New Card/]);
    await expect(scene(page, "New Card")).toBeFocused();
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(button(page, UNPLACED)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(button(page, IN_HOME)).toBeFocused();
    await page.keyboard.press("Space");
    await said(page, "New Card added: 1 of 1 in Home.");

    await page.getByRole("tab", { name: "Scenes" }).click();
    await page.getByRole("button", { name: "Overview" }).click();
    const home = page.getByRole("region", { name: "Home" });
    await expect(home.getByRole("row", { name: "New Card", exact: true })).toBeVisible();
  });

  test("a wheel without any scene can be filled", async ({ page }) => {
    await openWheel(page, { ...example(), scenes: [] });
    await button(page, "Add the first scene of Storm").click();
    await expect(placed(page)).toHaveText([/New Card/]);
    await button(page, UNPLACED).click();
    await expect(unplaced(page)).toHaveText([/New Card/]);
  });

  test("the wheels by chapter have the same", async ({ page }) => {
    await openWheel(page);
    await chooseLayout(page, "By chapter");
    await button(page, IN_HOME).click();
    await said(page, "New Card added: 1 of 1 in Home.");
    await scene(page, "Ash").hover();
    await button(page, BETWEEN).focus();
    await page.keyboard.press("Enter");
    await said(page, "New Card added: 2 of 3 in Arrival.");
    await expectAccessible(page);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a finger adds scenes with the plus and with the menu", async ({ page }) => {
    await openWheel(page);
    for (const name of [IN_HOME, UNPLACED]) {
      const box = await button(page, name).locator("circle").boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(24);
    }
    await expectAccessible(page);
    await button(page, UNPLACED).tap();
    await expect(unplaced(page)).toHaveCount(3);
    await button(page, IN_HOME).tap();
    await expect(placed(page)).toHaveCount(4);
    // Where a finger can take hold of its grip is over the middle of it.
    await scene(page, "Rose").click({ button: "right", force: true });
    await page.getByRole("menuitem", { name: "Add before" }).tap();
    await said(page, "New Card added: 1 of 2 in Storm.");
    await expect(scene(page, "New Card").and(page.locator(":focus"))).toHaveCount(1);
  });
});
