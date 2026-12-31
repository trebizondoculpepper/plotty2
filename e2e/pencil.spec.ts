import { expect, test, type Page } from "@playwright/test";
import { expectAutosaved } from "./autosaved.ts";
import { openBlank } from "./open.ts";
import { rename } from "./storyTitle.ts";

const REST = /favicon.*\.svg$/;
const icon = (page: Page) => page.locator('link[rel="icon"]');

/** Writes down each icon that the page gets from now on. */
async function watch(page: Page) {
  await icon(page).evaluate((link: HTMLLinkElement) => {
    const seen: string[] = [];
    Reflect.set(window, "icons", seen);
    new MutationObserver(() => seen.push(link.getAttribute("href") ?? "")).observe(link, {
      attributeFilter: ["href"],
    });
  });
}
const icons = (page: Page) => page.evaluate<string[]>("icons");
/** Longer than a stroke takes. */
const aWhile = (page: Page) => page.waitForTimeout(1200);

test("the pencil writes once after each autosave, and rests again", async ({ page }) => {
  await openBlank(page);
  await expect(icon(page)).toHaveAttribute("href", REST);
  await watch(page);
  await aWhile(page);
  expect(await icons(page)).toEqual([]);
  await rename(page, "Ash");
  await expectAutosaved(page);
  await expect.poll(async () => (await icons(page)).at(-1)).toMatch(REST);
  await aWhile(page);
  const first = await icons(page);
  expect(first).toHaveLength(7);
  expect(first.filter((each) => REST.test(each))).toHaveLength(1);
  // The browser can show each of them.
  const sizes = await page.evaluate(
    (all) =>
      Promise.all(
        all.map(async (href) => {
          const picture = new Image();
          picture.src = href;
          await picture.decode();
          return picture.naturalWidth;
        }),
      ),
    first,
  );
  expect(Math.min(...sizes)).toBeGreaterThan(0);
  await rename(page, "Ashes");
  await expect.poll(async () => (await icons(page)).length).toBe(14);
  // Opening the story again saves nothing.
  await page.reload();
  await watch(page);
  await aWhile(page);
  expect(await icons(page)).toEqual([]);
});

test("the pencil stays still when a save fails", async ({ page }) => {
  await openBlank(page);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("No", "QuotaExceededError");
    };
  });
  await watch(page);
  await rename(page, "Ash");
  await expect(page.getByRole("alert").first()).toBeVisible();
  await aWhile(page);
  expect(await icons(page)).toEqual([]);
});

test("the pencil stays still for who wants less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openBlank(page);
  await watch(page);
  await rename(page, "Ash");
  await expectAutosaved(page);
  await aWhile(page);
  expect(await icons(page)).toEqual([]);
});
