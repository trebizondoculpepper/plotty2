import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

/** A window of 1280 by 1024 pixels at 400%. */
const LOW = { width: 320, height: 256 };

const top = (page: Page) => page.getByRole("banner");
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const scrolled = (page: Page) => page.evaluate(() => window.scrollY);

/** What has the focus, if the bar lies over any of it. */
const behindBar = (page: Page) =>
  page.evaluate(() => {
    const bar = document.querySelector("header");
    const { activeElement } = document;
    // Only what comes after the bar can be under it.
    const isAfter = Node.DOCUMENT_POSITION_FOLLOWING;
    if (!bar || !activeElement || bar.contains(activeElement)) return null;
    if (!(bar.compareDocumentPosition(activeElement) & isAfter)) return null;
    const box = activeElement.getBoundingClientRect();
    const { bottom } = bar.getBoundingClientRect();
    return box.top < bottom - 1 && box.bottom > 0 ? activeElement.outerHTML.slice(0, 120) : null;
  });

/** Forty scenes, so that each view is longer than the window. */
function long() {
  const story = example();
  const more = Array.from({ length: 36 }, (_, i) => ({
    ...story.scenes[0],
    id: `more${i}`,
    title: `Scene ${i}`,
  }));
  return { ...story, scenes: [...story.scenes, ...more] };
}

for (const view of ["Tags", "Text", "Ideas", "Setup"]) {
  test(`nothing in ${view} gets the focus under the bar in a low window`, async ({ page }) => {
    await openScenes(page, long());
    await page.setViewportSize(LOW);
    await tab(page, view).press("Enter");
    const behind: string[] = [];
    for (const key of ["Tab", "Shift+Tab"]) {
      for (let i = 0; i < 40; i++) {
        // oxlint-disable-next-line no-await-in-loop -- one key after another
        await page.keyboard.press(key);
        // oxlint-disable-next-line no-await-in-loop -- as above
        const found = await behindBar(page);
        if (found) behind.push(found);
      }
    }
    expect(behind).toEqual([]);
  });
}

test("in a low window the bar scrolls away, and the keys bring it back", async ({ page }) => {
  await openScenes(page, long());
  await page.setViewportSize(LOW);
  await tab(page, "Text").click();
  await expect(page.locator("[data-reads]").first()).toBeAttached();
  await page.evaluate(() => window.scrollTo({ top: 2000, behavior: "instant" }));
  await expect(top(page)).not.toBeInViewport();
  await expectAccessible(page);
  // Its place at the top is free for the tools of the text.
  await page.mouse.move(160, 128);
  await page.mouse.wheel(0, -40);
  const tools = page.getByRole("button", { name: "Contents", exact: true });
  await expect.poll(async () => (await tools.boundingBox())?.y).toBeLessThan(20);

  await tools.focus();
  await page.keyboard.press("Shift+Tab");
  await tab(page, "Text").focus();
  await expect(tab(page, "Text")).toBeInViewport({ ratio: 1 });
  // It stays there when the arrow keys open another view, which would go to its scene.
  await page.keyboard.press("ArrowLeft");
  await expect(tab(page, "Intensity")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Text")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("[data-reads]").first()).toBeAttached();
  await expect(tab(page, "Text")).toBeInViewport({ ratio: 1 });
});

test("from a height of 400 pixels the bar stays in sight", async ({ page }) => {
  await openScenes(page, long());
  await page.setViewportSize({ width: 320, height: 400 });
  await tab(page, "Text").click();
  await page.evaluate(() => window.scrollTo({ top: 2000, behavior: "instant" }));
  expect(await scrolled(page)).toBeGreaterThan(1000);
  await expect(top(page)).toBeInViewport({ ratio: 1 });
  // And it goes and comes with the height alone.
  await page.setViewportSize({ width: 320, height: 399 });
  await expect(top(page)).not.toBeInViewport();
  await page.setViewportSize({ width: 320, height: 400 });
  await expect(top(page)).toBeInViewport({ ratio: 1 });
});
