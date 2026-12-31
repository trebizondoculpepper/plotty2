import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Belonging, Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { inspectorNamed } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const idea = (id: string, text: string, belongsTo: readonly Belonging[], more = {}): Idea => ({
  ...{ id, text, belongsTo, type: "event", x: 0, y: 0, where: "board", reason: "" },
  ...{ color: null, drawing: "", tags: [], passages: [], became: [] },
  ...more,
});
const linkedTo = (id: string): Belonging => ({ kind: "scene", id });

/** Two ideas of Ash, one of Fog, which is unplaced, a resolved one of Rose, and one of a chapter. */
const story = (): Story => ({
  ...example(),
  ideas: [
    idea("i1", "Glass", [linkedTo("sash")]),
    idea("i2", "Slipper", [linkedTo("sash"), linkedTo("sfog")], { x: 300 }),
    idea("i3", "Thorn", [linkedTo("srose")], { where: "retired", x: 600 }),
    idea("i4", "Bells", [{ kind: "chapter", id: "cstorm" }], { x: 900 }),
  ],
});

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
/** Those of scenes. A chapter has one of its own. */
const bulbs = (page: Page) => page.locator("[data-bulb^=s], [data-bulb^=m]");
const inspector = (page: Page) => inspectorNamed(page, /^Scene Inspector/);
const heading = (page: Page) =>
  inspector(page).getByRole("button", { name: /^Linked ideas( \(\d+\))?$/ });
const card = (page: Page, name: string) => page.getByRole("row", { name, exact: true });

/** The ideas are open, in sight, and have the focus. */
async function expectIdeas(page: Page, count: number) {
  await expect(heading(page)).toHaveText(new RegExp(`Linked ideas \\(${count}\\)$`));
  await expect(heading(page)).toHaveAttribute("aria-expanded", "true");
  await expect(heading(page)).toBeFocused();
  await expect(heading(page)).toBeInViewport({ ratio: 1 });
}

async function scenesOf(marks: Locator) {
  const ids = await marks.evaluateAll((all) => all.map((each) => each.getAttribute("data-bulb")));
  return ids.map(String).toSorted((a, b) => a.localeCompare(b));
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
});

test("a card has it with its ideas, and it leads to them with the keys", async ({ page }) => {
  await openScenes(page, story());
  expect(await scenesOf(bulbs(page))).toEqual(["sash", "sfog"]);
  // Folded before, they open.
  await card(page, "Ash").press("Enter");
  await heading(page).click();
  await expect(heading(page)).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Escape");

  const bulb = button(page, "Linked ideas of Ash (2)");
  await bulb.press("Enter");
  await expectIdeas(page, 2);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(bulb).toBeFocused();
});

test("it goes with the last idea that isn’t resolved, and comes back", async ({ page }) => {
  await openScenes(page, story());
  await button(page, "Linked ideas of Fog (1)").click();
  await expectIdeas(page, 1);
  await button(page, "Unlink Slipper").press("Enter");
  await expect(bulbs(page)).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(card(page, "Fog")).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(bulbs(page)).toHaveCount(2);

  // A resolved one is still in the Inspector, and lights it once it is reopened.
  await card(page, "Rose").press("Enter");
  await heading(page).press("Enter");
  await heading(page).press("Enter");
  await inspector(page).getByRole("button", { name: "Resolved (1)" }).click();
  await button(page, "Open Thorn").click();
  await inspectorNamed(page, /^Idea Inspector/)
    .getByRole("button", { name: /^Reopen/ })
    .click();
  await expect(button(page, "Linked ideas of Rose (1)")).toBeVisible();
});

test("on the wheel it opens the ideas, and nothing is moved, turned or renamed", async ({
  page,
}) => {
  await openScenes(page, story());
  await tab(page, "Wheel").click();
  const option = (name: RegExp) => page.getByRole("option", { name });
  await expect(option(/^Ash.*, 2 linked ideas$/)).toHaveCount(1);
  await expect(option(/^Fog.*, 1 linked idea$/)).toHaveCount(1);
  await expect(option(/^Rose[^,]*$/)).toHaveCount(1);
  const before = await page
    .locator("svg[aria-label=Wheel] [data-scene]")
    .evaluateAll((all) =>
      all.map((each) => [each.getAttribute("data-scene"), each.querySelector("path")?.outerHTML]),
    );
  for (const [id, count] of [
    ["sfog", 1],
    ["sash", 2],
  ] as const) {
    await page.locator(`[data-bulb=${id}]`).click();
    await expectIdeas(page, count);
    await page.keyboard.press("Escape");
    await expect(page.locator(`[role=option][data-scene=${id}]`)).toBeFocused();
  }
  const after = await page
    .locator("svg[aria-label=Wheel] [data-scene]")
    .evaluateAll((all) =>
      all.map((each) => [each.getAttribute("data-scene"), each.querySelector("path")?.outerHTML]),
    );
  expect(after.filter(([, path]) => path)).toEqual(before.filter(([, path]) => path));

  // The keys have the menu.
  await option(/^Fog/).press("Shift+F10");
  await page.getByRole("menuitem", { name: "Linked ideas (1)" }).press("Enter");
  await expectIdeas(page, 1);
  await page.keyboard.press("Escape");
  await option(/^Rose/).press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "New linked idea…" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^Linked ideas/ })).toHaveCount(0);
});

test("List and the contents of Text have it too", async ({ page }) => {
  await openScenes(page, story());
  await button(page, "Detail").click();
  await expect(button(page, "Linked ideas of Ash (2)")).toBeVisible();
  await button(page, "List").click();
  await page
    .getByRole("option", { name: /Ash/ })
    .getByRole("img", { name: "2 linked ideas" })
    .click();
  await expectIdeas(page, 2);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await tab(page, "Text").click();
  await button(page, "Contents").click();
  await button(page, "Linked ideas of Ash (2)").click();
  await expectIdeas(page, 2);
});

test("on a full wheel no bulb covers another", async ({ page }) => {
  const { scenes, ...rest } = story();
  const many = Array.from({ length: 90 }, (_, i) => ({
    ...scenes[0],
    id: `m${i}`,
    title: `M${i}`,
  }));
  await openScenes(page, {
    ...rest,
    scenes: [...many, ...scenes],
    ideas: [
      idea(
        "i1",
        "Glass",
        many.map(({ id }) => linkedTo(id)),
      ),
    ],
  });
  await tab(page, "Wheel").click();
  await expect(bulbs(page)).toHaveCount(90);
  const middles = await bulbs(page).evaluateAll((all) =>
    all.map((each) => {
      const { x, y, width } =
        each.querySelector("circle")?.getBoundingClientRect() ?? new DOMRect();
      return { x: x + width / 2, y: y + width / 2, width };
    }),
  );
  for (const [i, a] of middles.entries()) {
    const b = middles[(i + 1) % middles.length];
    expect(Math.hypot(a.x - b.x, a.y - b.y), `${i}`).toBeGreaterThanOrEqual(a.width - 1);
  }
});

test("it can be read in every skin", async ({ page }) => {
  await openScenes(page, story());
  test.setTimeout(120_000);
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await choose(page, skin);
    // oxlint-disable-next-line no-await-in-loop
    await expectAccessible(page);
  }
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a tap leads to the ideas", async ({ page }) => {
    await openScenes(page, story());
    await page.setViewportSize({ width: 320, height: 640 });
    const bulb = button(page, "Linked ideas of Ash (2)");
    await bulb.scrollIntoViewIfNeeded();
    await expectAccessible(page);
    await bulb.tap();
    await expectIdeas(page, 2);
  });
});
