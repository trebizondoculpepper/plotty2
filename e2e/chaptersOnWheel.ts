import { expect, type Locator, type Page } from "@playwright/test";
import { gripAt } from "./wheelGrip.ts";

/** The chapters of the book, which only show when there is more than one group. */
export const bands = (page: Page) =>
  page.getByRole("listbox", { name: "Chapters", exact: true }).getByRole("option");

export async function expectOrder(page: Page, chapters: string[], scenes: string[]) {
  await expect(bands(page)).toHaveText(chapters.map((name) => new RegExp(name)));
  const placed = page
    .getByRole("group", { name: "Placed scenes", exact: true })
    .getByRole("option");
  await expect(placed).toHaveCount(scenes.length);
  for (const [i, name] of scenes.entries()) {
    // oxlint-disable-next-line no-await-in-loop -- in their order
    await expect(placed.nth(i)).toHaveAccessibleName(name);
  }
}

/** Takes hold of the first and goes over the other, without letting go. */
export async function carry(page: Page, from: Locator, over: Locator | readonly [number, number]) {
  const start = await from.locator("text").first().boundingBox();
  const end =
    "locator" in over
      ? await over.locator("text").first().boundingBox()
      : { x: over[0], y: over[1], width: 0, height: 0 };
  if (!start || !end) throw new Error("Not on the page");
  const middle = [start.x + start.width / 2, start.y + start.height / 2] as const;
  // A scene is held by its grip, and a chapter anywhere.
  const isScene = (await from.getAttribute("data-band")) === null;
  const [x, y] = isScene ? await gripAt(page, middle) : middle;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 10, y + 10);
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 4 });
}
