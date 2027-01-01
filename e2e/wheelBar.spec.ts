import { contrast } from "../src/theme/colors.ts";
import type { Color } from "../src/model/story.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { button } from "./byName.ts";
import { expectCan, knowsAutosave, loadFile, openBlank } from "./open.ts";
import { chooseLayout, gear, options } from "./wheelBar.ts";
import { expectInFile } from "./storyTitle.ts";

/** Something on the page has the focus that isn't in the drawer. The browser's own bar can have it. */
const focusIsBehind = (page: Page) =>
  page.evaluate(() => {
    const now = document.activeElement;
    return now !== document.body && now?.closest("dialog") === null;
  });

test("a click beside the drawer closes it and selects nothing", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  const scene = page.getByRole("option", { name: "Snow" });
  const place = await scene.boundingBox();
  await gear(page).click();
  await page.mouse.click(place!.x + place!.width / 2, place!.y + place!.height / 2);
  await expect(options(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  await expect(scene).toHaveAttribute("aria-selected", "false");
  // Safari opens it without focusing the gear, as this does.
  await scene.focus();
  await gear(page).evaluate((button: HTMLButtonElement) => button.click());
  await expect(options(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(options(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
});

for (const { kind, layout, width } of [
  { kind: "novel", layout: "By chapter", width: 1300 },
  { kind: "play", layout: "By act", width: 1300 },
  { kind: "novel", layout: "By chapter", width: 320 },
  { kind: "play", layout: "By act", width: 320 },
] as const) {
  test(`the keys choose how the wheel of a ${kind} looks, ${width} pixels wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await knowsAutosave(page);
    await openBlank(page);
    await loadFile(page, { ...example(), kind });
    await page.getByRole("tab", { name: "Wheel" }).press("Enter");
    const list = (name: string) => page.getByRole("combobox", { name, exact: true });
    const book = page.getByRole("listbox", { name: /^Scenes/ });
    // Threads has a view of its own, and nothing of it is here.
    await expect(list("Show")).toHaveCount(0);
    await expect(page.getByRole("group", { name: /tags/i })).toHaveCount(0);
    await expect(list("Layout")).toHaveCount(0);
    await expect(gear(page)).toHaveAccessibleDescription(
      "Layout: Book. Scene size: Equal. Story structure guidance: Off",
    );
    await gear(page).focus();
    await expect(gear(page)).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(options(page)).toBeVisible();
    await expect(list("Layout").getByRole("option")).toHaveText(["Book", layout]);
    await expect(list("Layout")).toHaveValue("book");
    await expect(list("Arrangement")).toHaveCount(0);
    await expectAccessible(page);

    await expect(list("Layout")).toBeFocused();
    // It is a drawer, so the page behind it waits, and its end leads nowhere on the page.
    await expect(options(page).getByRole("heading", { name: "Wheel settings" })).toBeVisible();
    await page.keyboard.press("Shift+Tab");
    await expect(button(page, "Close Wheel settings")).toBeFocused();
    for (let i = 0; i < 6; i++) {
      // oxlint-disable-next-line no-await-in-loop -- each key goes on from the one before
      await page.keyboard.press("Tab");
      // oxlint-disable-next-line no-await-in-loop
      expect(await focusIsBehind(page)).toBe(false);
    }
    await list("Layout").focus();
    await page.keyboard.type("By");
    await expect(list("Layout")).toHaveValue("chapters");
    await expect(list("Layout")).toBeFocused();
    await expect(page.locator("[data-wheel]").nth(1)).toBeAttached();
    await page.keyboard.press("Tab");
    await expect(list("Arrangement")).toBeFocused();
    await expect(list("Arrangement").getByRole("option")).toHaveText(["Wrap", "Continuum"]);
    await expect(list("Arrangement")).toHaveValue("rows");
    await page.keyboard.type("C");
    await expect(list("Arrangement")).toHaveValue("line");
    await expect(list("Arrangement")).toBeFocused();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Escape");
    await expect(options(page)).toHaveCount(0);
    await expect(gear(page)).toBeFocused();
    await expect(gear(page)).toHaveAttribute("aria-expanded", "false");
    await expect(gear(page)).toHaveAccessibleDescription(
      `Layout: ${layout}. Arrangement: Continuum. Scene size: Equal. Story structure guidance: Off`,
    );
    await expect(list("Scene size")).toHaveCount(0);
    await expect(book.nth(1)).toBeAttached();
    await expectAccessible(page);

    // The story is as it was.
    await chooseLayout(page, "Book");
    await expect(gear(page)).toHaveAccessibleDescription(
      "Layout: Book. Scene size: Equal. Story structure guidance: Off",
    );
    await expect(list("Show")).toHaveCount(0);
    await expectInFile(page, true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    // So there is no step to take back.
    await expectCan(page, "Undo", false);
  });
}

for (const width of [320, 1300]) {
  test("View options stays in the first row at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScenes(page);
    await page.getByRole("tab", { name: "Wheel" }).click();
    const offset = () =>
      gear(page).evaluate((button) => {
        const row = document.querySelector('[data-part="bars"]')!.getBoundingClientRect();
        const face = button.getBoundingClientRect();
        return [face.top - row.top, row.right - face.right];
      });
    expect(await offset()).toEqual([8, 16]);
    await page.getByRole("option", { name: "Snow", exact: true }).click();
    expect(await offset()).toEqual([8, 16]);
  });
}

test("the gear is clear and whole in every skin", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    const { line, ground, drawn, room } = await gear(page).evaluate((button) => {
      const picture = button.querySelector("svg");
      const { width = 0, height = 0 } = picture?.getBoundingClientRect() ?? {};
      return {
        line: picture ? getComputedStyle(picture).stroke : "",
        ground: getComputedStyle(button).backgroundColor,
        drawn: Math.max(width, height),
        room: Math.min(button.clientWidth, button.clientHeight),
      };
    });
    expect(contrast(hex(line), hex(ground)), skin).toBeGreaterThanOrEqual(3);
    // Some space is left around it on every side.
    expect(room - drawn, skin).toBeGreaterThanOrEqual(12);
    /* oxlint-enable no-await-in-loop */
  }
});

/** "rgb(1, 2, 3)" as the app writes colours. One that lets something through is no answer. */
function hex(words: string): Color {
  const parts = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(words)?.slice(1);
  if (!parts) throw new Error(`Not a plain colour: ${words}`);
  return `#${parts.map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
}
