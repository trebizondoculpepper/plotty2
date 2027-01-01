import { expect, test, type Page } from "@playwright/test";
import { middleOf, SIZE, STORY_RIM } from "../src/features/wheel/geometry.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const slider = (page: Page) => page.getByRole("slider", { name: "Rotate Story" });
const box = (page: Page) => page.locator("[data-idle]");
const isIdle = (page: Page, is: boolean) =>
  expect(box(page)).toHaveAttribute("data-idle", String(is));

/** A point on the ring that turns the story, by its angle from the top. */
async function onRim(page: Page, angle: number) {
  const wheel = await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox();
  if (!wheel) throw new Error("There is no wheel");
  const [unit, radians] = [wheel.width / SIZE, (angle * Math.PI) / 180];
  const radius = middleOf(STORY_RIM) * unit;
  return [
    wheel.x + wheel.width / 2 + radius * Math.sin(radians),
    wheel.y + wheel.height / 2 - radius * Math.cos(radians),
  ] as const;
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 1000 });
  await page.clock.install();
  await openScenes(page, example());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await isIdle(page, false);
});

test("it fades five seconds after its last use, and alone", async ({ page }) => {
  await page.clock.runFor(4900);
  await isIdle(page, false);
  await page.clock.runFor(200);
  await isIdle(page, true);
  await expect(box(page)).toHaveCSS("opacity", "0.75");
  await expect(page.getByRole("group", { name: "Scene tools" })).toHaveCSS("opacity", "1");
  await expect(page.getByRole("group", { name: "Wheel", exact: true })).toHaveCSS("opacity", "1");

  // Over it for longer than that it stays.
  await slider(page).hover();
  await isIdle(page, false);
  await expect(box(page)).toHaveCSS("opacity", "1");
  await page.clock.runFor(20_000);
  await isIdle(page, false);
  await page.mouse.move(400, 60);
  await page.clock.runFor(4900);
  await isIdle(page, false);
  // Back in time, and the five seconds begin again.
  await slider(page).hover();
  await page.mouse.move(400, 60);
  await page.clock.runFor(4900);
  await isIdle(page, false);
  await page.clock.runFor(200);
  await isIdle(page, true);
});

test("each turn of the wheel wakes it, and holding the rim keeps it", async ({ page }) => {
  await page.clock.runFor(5100);
  await isIdle(page, true);
  await page.mouse.move(...(await onRim(page, 300)));
  for (let i = 0; i < 3; i++) {
    // oxlint-disable-next-line no-await-in-loop -- one swipe after the other
    await page.mouse.wheel(40, 0);
    // oxlint-disable-next-line no-await-in-loop
    await isIdle(page, false);
    // oxlint-disable-next-line no-await-in-loop
    await page.clock.runFor(4000);
    // oxlint-disable-next-line no-await-in-loop
    await isIdle(page, false);
  }
  await page.clock.runFor(1100);
  await isIdle(page, true);

  await page.mouse.down();
  // Holding it alone turns nothing yet.
  await page.mouse.move(...(await onRim(page, 320)), { steps: 4 });
  await isIdle(page, false);
  await page.clock.runFor(12_000);
  await isIdle(page, false);
  await page.mouse.up();
  await page.clock.runFor(4900);
  await isIdle(page, false);
  await page.clock.runFor(200);
  await isIdle(page, true);
  // Selecting a scene is no use of it.
  await page.getByRole("option", { name: "Ash", exact: true }).click();
  await isIdle(page, true);
});

test("the focus of the keys keeps it, and that of a click doesn’t", async ({ page }) => {
  await slider(page).click();
  await page.mouse.move(400, 60);
  await page.clock.runFor(5100);
  await expect(slider(page)).toBeFocused();
  await isIdle(page, true);
  await page.keyboard.press("ArrowRight");
  await isIdle(page, false);
  await page.clock.runFor(20_000);
  await isIdle(page, false);
  await button(page, "Reset Story").focus();
  await page.clock.runFor(20_000);
  await isIdle(page, false);
  await page.getByRole("tab", { name: "Wheel" }).focus();
  await page.clock.runFor(4900);
  await isIdle(page, false);
  await page.clock.runFor(200);
  await isIdle(page, true);
});

test("with less motion it changes at once", async ({ page }) => {
  await page.clock.runFor(5100);
  await expect(box(page)).toHaveCSS("transition-duration", "0.6s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(box(page)).toHaveCSS("transition-duration", "0s");
});

/** The least contrast of its words, whatever is behind it: the darkest or the lightest. */
const leastContrast = (page: Page) =>
  box(page).evaluate((element) => {
    const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!canvas) throw new Error("There is no canvas");
    const opacity = Number(getComputedStyle(element).opacity);
    const rgb = (color: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const light = (color: string, behind: number) => {
      const [red, green, blue] = rgb(color).map((part) => {
        const seen = (part * opacity + behind * (1 - opacity)) / 255;
        return seen <= 0.04045 ? seen / 12.92 : ((seen + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const contrasts = [...element.querySelectorAll("label, button:not(:disabled)")].flatMap(
      (words) => {
        const own = getComputedStyle(words);
        const isClear = own.backgroundColor === "rgba(0, 0, 0, 0)";
        const ground = isClear ? getComputedStyle(element).backgroundColor : own.backgroundColor;
        return [0, 255].map((behind) => {
          const [a, b] = [light(own.color, behind), light(ground, behind)];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      },
    );
    return Math.min(...contrasts);
  });

test("its words can be read in every skin while it is translucent", async ({ page }) => {
  test.setTimeout(120_000);
  await page.getByRole("option", { name: "Snow", exact: true }).click();
  await button(page, "Scene to the top: Snow").click();
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await page.mouse.move(400, 60);
      await page.clock.runFor(10_000);
      await isIdle(page, true);
      await expect(box(page)).toHaveCSS("opacity", "0.75");
      expect(await leastContrast(page), skin).toBeGreaterThanOrEqual(4.5);
      await expectAccessible(page);
    });
  }
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a tap wakes it and does what it says", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await slider(page).fill("90");
    await page.clock.runFor(5100);
    await isIdle(page, true);
    await button(page, "Reset Story").tap();
    await isIdle(page, false);
    await expect(slider(page)).toHaveValue("0");
  });
});
