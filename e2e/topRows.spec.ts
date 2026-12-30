import { expect, test, type Page } from "@playwright/test";
import { button } from "./byName.ts";
import { openScenes } from "./scenes.ts";
import { rename } from "./storyTitle.ts";
import { choose, colorful, SKIN_NAMES, view } from "./skins.ts";

const bar = (page: Page) => page.locator('[data-part="top"]');
const height = async (page: Page) => (await bar(page).boundingBox())?.height ?? 0;

/** The controls of the bar at the top that can be seen, row by row. */
const rows = (page: Page) =>
  bar(page).evaluate((header) => {
    const found: { middle: number; names: string[]; right: number }[] = [];
    for (const one of header.querySelectorAll("h1, search, [role=tab], button:not(search *)")) {
      const { top, height, right } = one.getBoundingClientRect();
      if (height === 0 || getComputedStyle(one).visibility === "hidden") continue;
      const middle = top + height / 2;
      const last = found.at(-1);
      const row = last && Math.abs(last.middle - middle) < 12 ? last : null;
      if (row) Object.assign(row, { right: Math.max(row.right, right) });
      else found.push({ middle, names: [], right });
      found.at(-1)?.names.push(one.textContent);
    }
    const menu = header.querySelector(":scope > button:last-of-type");
    return { found, menu: menu?.getBoundingClientRect().width ?? 0, end: header.clientWidth - 16 };
  });

for (const skin of ["Paper", "Aqua"]) {
  test(`no row of the top bar in ${skin} is there without need`, async ({ page }) => {
    test.slow();
    await openScenes(page, colorful());
    await choose(page, skin);
    for (let width = 1500; width >= 320; width -= 20) {
      await page.setViewportSize({ width, height: 800 });
      const { found, menu, end } = await rows(page);
      const [before, last] = found.slice(-2);
      // The menu has a row of its own only when it doesn't fit in the one above.
      if (before && last?.names.length === 1) {
        expect(before.right + 16 + menu, `${skin}, ${width} wide`).toBeGreaterThan(end);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      for (const { right } of found) expect(right).toBeLessThanOrEqual(width);
    }
  });
}

test("the page stays where it is when “Clear filters” comes and goes", async ({ page }) => {
  await openScenes(page, colorful());
  await choose(page, "Aqua");
  await view(page, "Threads").click();
  const name = page
    .getByRole("region", { name: "Tags to show" })
    .getByRole("button", { name: "Fear", exact: true });
  const place = async () => (await name.boundingBox())?.y;
  // The widest window in which it takes a line of its own.
  let grown = 0;
  for (let width = 1400; width > 1000 && grown === 0; width -= 10) {
    await page.setViewportSize({ width, height: 800 });
    // Before it is measured, since the click would scroll to it.
    await name.scrollIntoViewIfNeeded();
    const [before, at] = [await height(page), (await place()) ?? 0];
    await name.click();
    await expect(button(page, "Clear filters")).toBeVisible();
    grown = (await height(page)) - before;
    expect(await place()).toBeCloseTo(at, 0);
    await name.click();
    await expect(button(page, "Clear filters")).toHaveCount(0);
    expect(await place()).toBeCloseTo(at, 0);
  }
  expect(grown).toBeGreaterThan(20);
  await name.dblclick();
  await expect(page.getByRole("region", { name: "Tag window" })).toBeVisible();
});

test("the room that a page gets for “Clear filters” goes with the view", async ({ page }) => {
  await openScenes(page, colorful());
  await choose(page, "Aqua");
  await view(page, "Scenes").click();
  const room = () => page.evaluate(() => document.body.style.minHeight);
  const filter = page.getByRole("combobox", { name: "Dim scenes without" });
  await button(page, "Stamps").click();
  // Any window in which it takes a line of its own.
  for (let width = 1400; width > 1000 && (await room()) === ""; width -= 10) {
    await page.setViewportSize({ width, height: 400 });
    await filter.selectOption("");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await filter.selectOption("star");
    await expect(button(page, "Clear filters")).toBeVisible();
  }
  await page.keyboard.press("Escape");
  expect(await room()).not.toBe("");
  await view(page, "Story").click();
  await expect(button(page, "Clear filters")).toBeVisible();
  expect(await room()).toBe("");
});

const LONG = "The Girl Who Swept the Ashes and Lost a Glass Shoe on the Stairs at Midnight";

test("a long title leaves the search, the tabs and the buttons their places", async ({ page }) => {
  test.slow();
  await openScenes(page, colorful());
  await rename(page, LONG);
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveAccessibleName(LONG);
  await expect(heading).toHaveAttribute("title", LONG);
  for (const skin of SKIN_NAMES) {
    // One page has one skin and one size at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    for (const width of [1500, 1000, 640, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const what = `${skin}, ${width} wide`;
      const box = await heading.boundingBox();
      expect(box?.width, what).toBeLessThanOrEqual(240);
      expect(box?.height, what).toBeLessThan(50);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), what).toBe(width);
      for (const { right } of (await rows(page)).found)
        expect(right, what).toBeLessThanOrEqual(width);
      await expect(button(page, "Menu")).toBeInViewport({ ratio: 1 });
    }
    /* oxlint-enable no-await-in-loop */
  }
});
