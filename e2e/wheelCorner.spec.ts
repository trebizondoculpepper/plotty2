import { expect, test, type Page } from "@playwright/test";
import { chooseGuide } from "../src/model/guide.ts";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { chooseLayout } from "./wheelBar.ts";

const corner = (page: Page) => page.getByRole("group", { name: "Turning" });

/** With forty narrow scenes in the ring, and all that can stand in the hub. */
function long(): Story {
  const story = chooseGuide(example(), "monomyth");
  const [first] = story.scenes;
  const more = Array.from({ length: 37 }, (_, i) => ({
    ...first,
    id: `more${i}`,
    title: `More ${i}`,
    chapter: story.chapters[i % 3].id,
  }));
  return { ...story, scenes: [...story.scenes, ...more] };
}

async function openWheel(page: Page) {
  await openScenes(page, long());
  await page.getByRole("tab", { name: "Wheel" }).click();
}

/** How much of what has the focus lies under the controls, from 0 to 1. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const one = document.activeElement;
    const over = document.querySelector("[data-corner]");
    if (!one || !over || over.contains(one)) return 0;
    const [a, b] = [one.getBoundingClientRect(), over.getBoundingClientRect()];
    const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return wide > 0 && high > 0 ? (wide * high) / (a.width * a.height) : 0;
  });

for (const [width, height] of [
  [1300, 800],
  [900, 600],
  [320, 600],
] as const) {
  test(`the rotation is at the bottom right, ${width} wide, and covers no focus`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await openWheel(page);
    await expect(corner(page)).toBeInViewport({ ratio: 1 });
    const box = await corner(page).boundingBox();
    if (!box) throw new Error("It isn’t there.");
    expect(box.x + box.width).toBeGreaterThan(width - 40);
    expect(box.y + box.height).toBeGreaterThan(height - 60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    // Everything on the wheel that Tab and the arrow keys reach.
    await button(page, "View options").focus();
    for (let i = 0; i < 150; i++) {
      // One key after the other.
      /* oxlint-disable no-await-in-loop */
      const isInGroup = await page.evaluate(
        () => document.activeElement?.closest("[role=listbox], [role=toolbar]") !== null,
      );
      const isLast = await page.evaluate(() => {
        const group = document.activeElement?.closest("[role=listbox], [role=toolbar]");
        const all = group?.querySelectorAll("[role=option], [role=button], button");
        return all === undefined || all[all.length - 1] === document.activeElement;
      });
      await page.keyboard.press(isInGroup && !isLast ? "ArrowRight" : "Tab");
      expect(
        await covered(page),
        await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120)),
      ).toBeLessThan(0.5);
      if (
        await corner(page)
          .getByRole("slider")
          .evaluate((one) => one === document.activeElement)
      )
        break;
      /* oxlint-enable no-await-in-loop */
    }
    await expect(corner(page).getByRole("slider")).toBeFocused();

    // Also what lies right behind the controls when it gets the focus.
    const hidden = await page.locator("[data-part=wheel] [tabindex]").evaluateAll((all) =>
      all.flatMap((one) => {
        const over = document.querySelector("[data-corner]");
        if (!(one instanceof SVGElement) || !over) return [];
        window.scrollTo(0, 0);
        const from = one.getBoundingClientRect().top - over.getBoundingClientRect().top;
        window.scrollBy(0, from - 10);
        one.focus();
        const [a, b] = [one.getBoundingClientRect(), over.getBoundingClientRect()];
        const isInside = a.left >= b.left && a.right <= b.right && a.top >= b.top;
        const half = a.top + a.height / 2 > b.top && a.left + a.width / 2 > b.left;
        return isInside || half ? [one.getAttribute("aria-label")] : [];
      }),
    );
    expect(hidden).toEqual([]);

    // At the end of the page nothing of the circle is under it.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const gap = await page.evaluate(() => {
      const wheel = document.querySelector("[data-part=wheel]")?.getBoundingClientRect();
      const over = document.querySelector("[data-corner]")?.getBoundingClientRect();
      if (!wheel || !over) return -1;
      const [x, y] = [(wheel.left + wheel.right) / 2, (wheel.top + wheel.bottom) / 2];
      // The outer edge of the rim is 566 of the 576 units from the middle to the side.
      return Math.hypot(over.left - x, over.top - y) / (wheel.width / 2);
    });
    expect(gap).toBeGreaterThan(0.99);
    await expectAccessible(page);
  });
}

test("it is there for the circle of the book only, and is never wider than the page", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 600 });
  await openWheel(page);
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    await expect(corner(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), skin).toBe(320);
    /* oxlint-enable no-await-in-loop */
  }
  await chooseLayout(page, "By chapter");
  await expect(corner(page)).toHaveCount(0);
});
