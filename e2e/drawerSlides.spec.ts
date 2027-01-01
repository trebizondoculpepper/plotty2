import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";

const drawer = (page: Page) => page.getByRole("dialog", { name: "Wheel settings" });
const slides = (page: Page) => page.evaluate(() => Number(document.body.dataset.slides ?? 0));

/** Opens the Wheel, counts each slide of a drawer, and stops it at its start when `isHeld`. */
async function openWheel(page: Page, isHeld = false) {
  await openScenes(page, example());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.evaluate((hold) => {
    document.addEventListener("transitionrun", ({ target, propertyName }) => {
      if (!(target instanceof HTMLDialogElement) || propertyName !== "translate") return;
      document.body.dataset.slides = `${Number(document.body.dataset.slides ?? 0) + 1}`;
      if (!hold) return;
      for (const each of target.getAnimations()) {
        each.pause();
        each.currentTime = 0;
      }
    });
  }, isHeld);
}

for (const width of [1200, 320]) {
  test(`the drawer comes from the right edge and can be used at once, ${width} wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await openWheel(page, true);
    const gear = button(page, "View options");
    for (const round of [1, 2]) {
      // oxlint-disable-next-line no-await-in-loop -- one after another
      await gear.press("Enter");
      // oxlint-disable-next-line no-await-in-loop
      await expect.poll(() => slides(page)).toBe(round);
      // oxlint-disable-next-line no-await-in-loop
      const start = await drawer(page).evaluate((element) => ({
        left: Math.round(element.getBoundingClientRect().left),
        hasFocus: element.contains(document.activeElement),
        widest: document.documentElement.scrollWidth,
        scrolled: [window.scrollX, element.scrollLeft],
      }));
      expect(start).toEqual({ left: width, hasFocus: true, widest: width, scrolled: [0, 0] });
      // Halfway it goes at once.
      // oxlint-disable-next-line no-await-in-loop
      await page.keyboard.press("Escape");
      // oxlint-disable-next-line no-await-in-loop
      await expect(drawer(page)).toHaveCount(0);
      // oxlint-disable-next-line no-await-in-loop
      await expect(gear).toBeFocused();
    }
  });
}

test("the drawer ends at the edge, and doesn’t slide again when a choice changes", async ({
  page,
}) => {
  await openWheel(page);
  await button(page, "View options").click();
  await expectAccessible(page);
  const ends = () =>
    drawer(page).evaluate((element) => [
      element.getBoundingClientRect().right - document.documentElement.clientWidth,
      getComputedStyle(element).translate,
    ]);
  expect(await ends()).toEqual([0, "none"]);
  await page.getByRole("switch", { name: "Show rotation controls" }).click();
  await page.getByRole("combobox", { name: "Layout" }).selectOption("By chapter");
  await expect(drawer(page)).toBeVisible();
  expect(await ends()).toEqual([0, "none"]);
  expect(await slides(page)).toBe(1);
});

test("the drawer is there at once where the device asks for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openWheel(page, true);
  await button(page, "View options").press("Enter");
  await expect(drawer(page)).toBeInViewport({ ratio: 1 });
  expect(await slides(page)).toBe(0);
});
