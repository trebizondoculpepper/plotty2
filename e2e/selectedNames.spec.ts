import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { pick } from "./picker.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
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
  await expect(page.getByRole("dialog", { name: "Colour of 3 scenes" })).toBeVisible();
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

const opener = (page: Page) => bar(page).getByRole("button", { name: /^\d+ scenes? selected$/ });
const list = (page: Page) => page.getByRole("dialog", { name: "Selected scenes" });
const rows = (page: Page) => list(page).getByRole("listitem");
const out = (page: Page, name: string) =>
  list(page).getByRole("button", { name: `Deselect ${name}`, exact: true });
const onWheel = (page: Page) => page.locator('main [data-scene][aria-selected="true"]');
const wheelBox = (page: Page) => page.locator("main svg").first().boundingBox();
/** Nothing behind the open list can be used. */
const BEHIND = ["landmark-one-main", "page-has-heading-one"];

/** Selects the scenes of the ring and of the track one after the other, by keys. */
async function selectOnWheel(page: Page, many: number, text = story()) {
  await openScenes(page, text);
  await view(page, "Wheel").click();
  await page.locator('main [data-scene="sash"]').focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  for (let at = 1; at < many; at++) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.keyboard.press("Shift+ArrowRight");
  }
  await expect(onWheel(page)).toHaveCount(many);
}

test("on the wheel, names that don’t fit are in a list, where single scenes are let go by keys", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 700 });
  await selectOnWheel(page, 4);
  const before = await wheelBox(page);
  await expect(names(page)).toHaveCount(0);
  await expect(opener(page)).toHaveAccessibleName("4 scenes selected");
  await opener(page).press("Enter");
  await expect(rows(page)).toHaveText([/^Ash/, /^Snow/, new RegExp(`^${LONG}`), /^Fog/]);
  await expect(out(page, "Ash")).toBeFocused();
  await expectAccessible(page, BEHIND);
  expect(await wheelBox(page)).toEqual(before);

  // In the middle the next one has the focus, and at the end the one before.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(out(page, LONG)).toBeFocused();
  await expectSaid(page, "Snow is not selected any more. 3 scenes selected.");
  await expect(onWheel(page)).toHaveCount(3);
  await page.keyboard.press("Tab");
  await expect(out(page, "Fog")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(out(page, LONG)).toBeFocused();
  await expect(rows(page)).toHaveCount(2);

  // What is left is what a command is about.
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  await expect(opener(page)).toBeFocused();
  await expect(onWheel(page)).toHaveCount(2);
  await expectCan(page, "Undo", false);
  await button(page, "Colour 2 scenes").press("Enter");
  await pick(page, "Colour of 2 scenes", "Lime");
  await opener(page).press("Enter");
  await expect(rows(page).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await view(page, "Scenes").click();
  const own = (id: string) =>
    scene(page, id).evaluate((each: HTMLElement) => each.style.getPropertyValue("--own"));
  expect(await own("srose")).toBe(await own("sash"));
  expect(await own("ssnow")).toBe("");
  await chooseInMenu(page, "Undo");
  expect(await own("srose")).not.toBe(await own("sash"));
});

test("the last scene can be let go too, and the focus is on it on the wheel", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const before = story();
  // Two with the same title are told apart.
  await selectOnWheel(page, 2, {
    ...before,
    scenes: before.scenes.map((each) =>
      ["sash", "ssnow"].includes(each.id) ? { ...each, title: LONG } : each,
    ),
  });
  const box = await wheelBox(page);
  await opener(page).press("Enter");
  await expect(out(page, `${LONG}, 1 of 2 in Arrival`)).toBeFocused();
  await expect(rows(page).last()).toContainText(`${LONG}, 2 of 2 in Arrival`);
  await page.keyboard.press("Enter");
  await expect(out(page, LONG)).toBeFocused();
  await expect(opener(page)).toHaveAccessibleName("1 scene selected");
  await expect(onWheel(page)).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(list(page)).toHaveCount(0);
  await expect(page.locator('main [data-scene="ssnow"][role="option"]')).toBeFocused();
  await expect(onWheel(page)).toHaveCount(0);
  expect(await wheelBox(page)).toEqual(box);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the names come back when there is room, whatever the wheel shows", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 700 });
  await selectOnWheel(page, 3);
  await expect(opener(page)).toBeVisible();
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect(opener(page)).toHaveCount(0);
  await expect(names(page)).toHaveText(["Ash", "Snow", LONG]);
  await names(page).last().scrollIntoViewIfNeeded();
  await expect(names(page).last()).toBeInViewport({ ratio: 1 });
  // The wheel cuts the long title off in the middle of a word, as it did before.
  await expectAccessible(page, ["label-content-name-mismatch"]);

  // Once closed, the list gives way to them too.
  await page.setViewportSize({ width: 700, height: 700 });
  await opener(page).press("Enter");
  await out(page, LONG).press("Enter");
  await expect(out(page, "Snow")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(names(page)).toHaveText(["Ash", "Snow"]);
  await expect(opener(page)).toHaveCount(0);
  await expect(page.locator('main [data-scene="ssnow"][role="option"]')).toBeFocused();
  await expect(onWheel(page)).toHaveCount(2);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 500 } });

  test("a long list scrolls, and a tap outside closes it without a change", async ({ page }) => {
    const { scenes, ...rest } = story();
    const more = Array.from({ length: 12 }, (_, i) => ({
      ...scenes[1],
      id: `more${i}`,
      title: `${LONG} ${i}`,
    }));
    await selectOnWheel(page, 14, { ...rest, scenes: [scenes[0], scenes[1], ...more] });
    await opener(page).tap();
    await expect(rows(page)).toHaveCount(14);
    await expect(list(page)).toBeInViewport({ ratio: 1 });
    const box = await list(page).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(312);
    await out(page, `${LONG} 11`).scrollIntoViewIfNeeded();
    await out(page, `${LONG} 11`).tap();
    await expect(rows(page)).toHaveCount(13);
    await expectAccessible(page, BEHIND);
    await page.touchscreen.tap(160, 20);
    await expect(list(page)).toHaveCount(0);
    await expect(onWheel(page)).toHaveCount(13);
  });
});
