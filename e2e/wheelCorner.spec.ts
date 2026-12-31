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

const tools = (page: Page) => page.getByRole("group", { name: "Scene tools" });

/** How much of what has the focus lies under the controls, from 0 to 1. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const one = document.activeElement;
    if (!one || one.closest("[data-corner]")) return 0;
    const a = one.getBoundingClientRect();
    const parts = [...document.querySelectorAll("[data-corner]")].map((over) => {
      const b = over.getBoundingClientRect();
      const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      return wide > 0 && high > 0 ? (wide * high) / (a.width * a.height) : 0;
    });
    return parts.reduce((sum, part) => sum + part, 0);
  });

for (const [width, height] of [
  [1300, 800],
  [900, 600],
  [320, 600],
] as const) {
  test(`the tools stand in the corners, ${width} wide, and cover no focus`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await openWheel(page);
    await expect(corner(page)).toBeInViewport({ ratio: 1 });
    const box = await corner(page).boundingBox();
    if (!box) throw new Error("It isn’t there.");
    expect(box.x + box.width).toBeGreaterThan(width - 40);
    expect(box.y + box.height).toBeGreaterThan(height - 60);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const own = await tools(page).boundingBox();
    if (!own) throw new Error("It isn’t there.");
    expect(own.x).toBeLessThan(40);
    // On a phone it stands above the rotation.
    expect(own.y + own.height).toBeGreaterThan((width < 540 ? box.y : height) - 60);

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
          .getByRole("slider", { name: "Rotate Story" })
          .evaluate((one) => one === document.activeElement)
      )
        break;
      /* oxlint-enable no-await-in-loop */
    }
    await expect(corner(page).getByRole("slider", { name: "Rotate Story" })).toBeFocused();

    // Also what lies right behind the controls when it gets the focus.
    const hidden = await page.locator("[data-part=wheel] [tabindex]").evaluateAll((all) =>
      all.flatMap((one) => {
        const overs = [...document.querySelectorAll("[data-corner]")];
        if (!(one instanceof SVGElement)) return [];
        return overs.flatMap((over) => {
          window.scrollTo(0, 0);
          const from = one.getBoundingClientRect().top - over.getBoundingClientRect().top;
          window.scrollBy(0, from - 10);
          one.blur();
          one.focus();
          const [a, b] = [one.getBoundingClientRect(), over.getBoundingClientRect()];
          const isInside = a.left >= b.left && a.right <= b.right && a.top >= b.top;
          const [x, y] = [a.left + a.width / 2, a.top + a.height / 2];
          const half = y > b.top && x > b.left && x < b.right;
          return isInside || half ? [one.getAttribute("aria-label")] : [];
        });
      }),
    );
    expect(hidden).toEqual([]);

    // At the end of the page nothing of the circle is under it.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const gaps = await page.evaluate(() => {
      const wheel = document.querySelector("[data-part=wheel]")?.getBoundingClientRect();
      if (!wheel) return [];
      const [x, y] = [(wheel.left + wheel.right) / 2, (wheel.top + wheel.bottom) / 2];
      const corners = [...document.querySelectorAll("[data-corner], [aria-label='View options']")];
      return corners.map((one) => {
        const { left, right, top, bottom } = one.getBoundingClientRect();
        const [wide, high] = [Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0)];
        // The outer edge of the rim is 566 of the 576 units from the middle to the side.
        return Math.hypot(wide, high) / (wheel.width / 2);
      });
    });
    expect(gaps).toHaveLength(3);
    expect(Math.min(...gaps)).toBeGreaterThan(0.95);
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

test("choosing scenes never moves the wheel, and what is between the tools is the wheel’s", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 800 });
  await openWheel(page);
  const wheel = page.getByRole("group", { name: "Wheel", exact: true });
  const actions = button(page, "Scene actions");
  const parts = [wheel, tools(page), actions, button(page, "View options")];
  const places = () => Promise.all(parts.map((one) => one.boundingBox()));
  const before = await places();
  // Without a scene, what needs none works, and the rest says what it needs.
  await expect(actions).toHaveAttribute("aria-disabled", "true");
  await button(page, "Jotter").first().click();
  await expect(page.getByRole("region", { name: "Jotter", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Jotter")).toBeFocused();

  await page.getByRole("option", { name: /^Fog/ }).click();
  await expect(actions).toHaveAttribute("aria-disabled", "false");
  expect(await places()).toEqual(before);
  await page.getByRole("option", { name: /^Mist/ }).click();
  expect(await places()).toEqual(before);
  await actions.click();
  await page.keyboard.press("Escape");
  await expect(actions).toBeFocused();
  expect(await places()).toEqual(before);

  // In the middle of the row, between the two groups of buttons.
  const at = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest("[data-part=wheel]") !== null,
    [650, 760],
  );
  expect(at).toBe(true);
  await page.mouse.click(110, 240);
  await expect(actions).toHaveAttribute("aria-disabled", "true");
  expect(await places()).toEqual(before);
});
