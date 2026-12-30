import { chooseLayout, chooseShown } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const rotate = (page: Page) => page.getByRole("slider", { name: "Rotate" });
const drawing = (page: Page) => page.getByRole("group", { name: "Wheel", exact: true });
const placed = (page: Page) =>
  page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option");
const shape = (page: Page, name: string) =>
  scene(page, name).locator("path").first().getAttribute("d");

/** A point of the wheel, by its distance from the centre and its angle from the top. */
async function on(page: Page, radius: number, angle: number) {
  const box = await drawing(page).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const [unit, radians] = [box.width / 1100, (angle * Math.PI) / 180];
  return [
    box.x + box.width / 2 + radius * unit * Math.sin(radians),
    box.y + box.height / 2 - radius * unit * Math.cos(radians),
  ] as const;
}

async function expectTop(page: Page, name: string) {
  await page.mouse.click(...(await on(page, 400, 0)));
  await expect(scene(page, name)).toHaveAttribute("aria-selected", "true");
}

// Ash, Snow and Rose are 116 degrees wide each, and the empty chapter Home has the last 12.
test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1400 });
    await page.clock.install();
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(placed(page)).toHaveCount(3);
    await page.evaluate(() => scrollTo(0, 0));
  });

  test("any scene comes to the top with the keys, and Reset puts the wheel back", async ({
    page,
  }) => {
    const before = await Promise.all(["Ash", "Fog"].map((name) => shape(page, name)));
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", "0°, Ash at the top");
    await expect(button(page, "Reset")).toBeDisabled();
    await expect(button(page, "Scene to the top")).toBeDisabled();

    for (const name of ["Ash", "Snow", "Rose"]) {
      // With none selected, the first one, and then the next of the last that was clicked.
      // The one that Tab reaches.
      await placed(page).and(page.locator('[tabindex="0"]')).focus();
      await page.keyboard.press("ArrowRight");
      await expect(scene(page, name)).toBeFocused();
      await button(page, `Scene to the top: ${name}`).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByText(`${name} is at the top.`)).toBeAttached();
      await expect(rotate(page)).toHaveAttribute(
        "aria-valuetext",
        new RegExp(`, ${name} at the top$`),
      );
      await expect(button(page, `Scene to the top: ${name}`)).toBeFocused();
      // What is drawn there is what a click finds.
      await expectTop(page, name);
      await expect(placed(page)).toHaveText([/Ash/, /Snow/, /Rose/]);
    }
    expect(await shape(page, "Ash")).not.toBe(before[0]);
    expect(await shape(page, "Fog")).toBe(before[1]);
    await expectAccessible(page);

    await button(page, "Reset").focus();
    await page.keyboard.press("Enter");
    await expect(rotate(page)).toBeFocused();
    expect(await shape(page, "Ash")).toBe(before[0]);
    await page.keyboard.press("ArrowRight");
    await expect(rotate(page)).toHaveValue("1");
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", "1°");
    // An unplaced scene stays on the track.
    await scene(page, "Fog").click();
    await expect(button(page, "Scene to the top")).toBeDisabled();
    // None of it changed the story.
    await expect(page.getByText("✓ No changes since the last file")).toBeVisible();
  });

  test("a scene that is dropped lands where it is on the turned wheel", async ({ page }) => {
    await rotate(page).fill("180");
    const [x, y] = await on(page, 500, 7);
    // Ash is from 181 to 296 now, and Snow goes on from there.
    const [endX, endY] = await on(page, 400, 285);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 8, y + 8);
    await page.mouse.move(endX, endY, { steps: 4 });
    await expect(page.getByText("In Arrival", { exact: true })).toBeVisible();
    await expect(page.locator('[data-landing="after"]')).toHaveCount(1);
    await expect(page.locator('[data-landing-in="carrival"]')).toHaveCount(1);
    await page.mouse.up();
    await expect(placed(page)).toHaveText([/Ash/, /Fog/, /Snow/, /Rose/]);
    await expect(rotate(page)).toHaveValue("180");
  });

  test("a sideways swipe turns it, and up and down scrolls the page", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.mouse.move(...(await on(page, 300, 0)));
    await page.mouse.wheel(-200, 10);
    await expect(rotate(page)).toHaveValue("50");
    await page.mouse.wheel(400, 0);
    await expect(rotate(page)).toHaveValue("310");
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.mouse.wheel(10, 200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await expect(rotate(page)).toHaveValue("310");
  });

  test("a twist turns it, but the little one of a pinch doesn’t", async ({ page }) => {
    // Only Safari sends these.
    const twist = (...angles: readonly number[]) =>
      drawing(page).evaluate((wheel, rotations) => {
        wheel.dispatchEvent(new Event("gesturestart"));
        for (const rotation of rotations) {
          wheel.dispatchEvent(Object.assign(new Event("gesturechange"), { rotation }));
        }
      }, angles);
    await twist(2, 6, 9);
    await expect(rotate(page)).toHaveValue("0");
    await twist(5, 12, 40);
    await expect(rotate(page)).toHaveValue("30");
    await twist(-15, -20);
    await expect(rotate(page)).toHaveValue("20");
  });

  test("the angle stays while the author looks at the chapters, and isn’t remembered", async ({
    page,
  }) => {
    await rotate(page).fill("90");
    await chooseLayout(page, "By chapter");
    await chooseLayout(page, "Book");
    await expect(rotate(page)).toHaveValue("90");
    await chooseShown(page, "Threads");
    await expect(rotate(page)).toHaveValue("90");
    await page.getByRole("tab", { name: "Scenes" }).click();
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(rotate(page)).toHaveValue("0");
  });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger turns the wheel and brings a scene to the top", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).tap();
    const box = await rotate(page).boundingBox();
    await rotate(page).tap({ position: { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) / 2 } });
    await expect(rotate(page)).not.toHaveValue("0");
    await scene(page, "Rose").tap();
    await button(page, "Scene to the top: Rose").tap();
    await expect(rotate(page)).toHaveAttribute("aria-valuetext", /Rose at the top$/);
    await button(page, "Reset").tap();
    await expect(rotate(page)).toHaveValue("0");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
