import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import type { Color } from "../src/model/story.ts";

const bar = (page: Page) => page.getByRole("region", { name: "This view", exact: true });
const names = (page: Page) => bar(page).getByRole("listitem");
const LONG = "The very long evening on which nobody at the ball could find a single matching shoe";

function story() {
  const { scenes, ...rest } = example();
  const colors: Record<string, Color> = { sash: "#d32f2f", srose: "#1976d2" };
  return {
    ...rest,
    scenes: scenes.map((scene) => ({
      ...scene,
      title: scene.id === "srose" ? LONG : scene.title,
      color: colors[scene.id] ?? scene.color,
    })),
  };
}

const scene = (page: Page, id: string) => page.locator(`[data-scene="${id}"]`).first();
const add = (page: Page, id: string) =>
  scene(page, id).click({ modifiers: ["ControlOrMeta"], position: { x: 6, y: 6 } });

test("every selected scene shows with its own title and colour", async ({ page }) => {
  await openScenes(page, story());
  await scene(page, "sash").click({ position: { x: 6, y: 6 } });
  await expect(bar(page).getByRole("button", { name: /the scene clicked last/ })).toBeVisible();
  await expect(names(page)).toHaveCount(0);

  await add(page, "srose");
  await expect(names(page)).toHaveText(["Ash", LONG]);
  const paint = (at: number) =>
    names(page)
      .nth(at)
      .locator("span")
      .evaluate((dot) => getComputedStyle(dot).backgroundColor);
  expect(await paint(0)).not.toBe(await paint(1));
  await add(page, "ssnow");
  await expect(names(page)).toHaveText(["Ash", "Snow", LONG]);
  await expectAccessible(page);

  // The button colours all that are named.
  await bar(page).getByRole("button", { name: "Colour 3 scenes" }).focus();
  await page.keyboard.press("Enter");
  const colors = page.getByRole("region", { name: "Colours" });
  await expect(colors).toContainText("3 scenes");
  await page.keyboard.press("Escape");

  await add(page, "srose");
  await expect(names(page)).toHaveText(["Ash", "Snow"]);
  await page.keyboard.press("Escape");
  await expect(names(page)).toHaveCount(0);
});

test("on a small page all the names can be reached, and nothing else moves", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openScenes(page, story());
  await scene(page, "sash").click({ position: { x: 6, y: 6 } });
  const height = await bar(page).evaluate((each) => each.getBoundingClientRect().height);
  await add(page, "srose");
  await add(page, "ssnow");
  const list = bar(page).getByRole("region", { name: "3 scenes selected" });
  await expect(list).toBeVisible();
  expect(await bar(page).evaluate((each) => each.getBoundingClientRect().height)).toBe(height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  // With the keys alone: the list comes right after its button, and the arrow keys scroll it.
  await bar(page).getByRole("button", { name: "Colour 3 scenes" }).focus();
  await page.keyboard.press("Tab");
  await expect(list).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => list.evaluate((each) => each.scrollLeft)).toBeGreaterThan(0);
  await names(page).last().scrollIntoViewIfNeeded();
  await expect(names(page).last()).toBeInViewport();
  await expectAccessible(page);
});

test("selected ideas show with their words", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Ideas" }).click();
  // Side by side, so that one never lies on the other.
  await page.evaluate(() => {
    const spots = [0.05, 0.05, 0.9, 0.6];
    let at = 0;
    Math.random = () => spots[at++ % spots.length];
  });
  const box = page.getByRole("textbox", { name: "New idea" });
  for (const words of ["Midnight", "Slipper"]) {
    // One field takes one idea at a time.
    /* oxlint-disable no-await-in-loop */
    await box.fill(words);
    await box.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: words })).toHaveCount(1);
    /* oxlint-enable no-await-in-loop */
  }
  const card = (name: string) =>
    page.getByRole("region", { name: "Board" }).getByRole("button", { name, exact: true });
  await card("Midnight, Event").click();
  await expect(names(page)).toHaveCount(0);
  await card("Slipper, Event").click({ modifiers: ["Shift"] });
  await expect(names(page)).toHaveText(["Midnight", "Slipper"]);
  await expect(bar(page).getByRole("button", { name: "Colour 2 ideas" })).toBeVisible();
});
