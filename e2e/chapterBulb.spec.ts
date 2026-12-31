import { expect, test, type Page } from "@playwright/test";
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
const linkedTo = (id: string): Belonging => ({ kind: "chapter", id });

/** One idea of Arrival, a resolved one of Storm, and one of a scene in Storm. */
const story = (): Story => ({
  ...example(),
  ideas: [
    idea("i1", "Bells", [linkedTo("carrival")]),
    idea("i2", "Frost", [linkedTo("cstorm")], { where: "retired", x: 300 }),
    idea("i3", "Thorn", [{ kind: "scene", id: "srose" }], { x: 600 }),
  ],
});

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
/** Those of chapters. */
const bulbs = (page: Page) => page.locator("[data-bulb^=c]");
const inspector = (page: Page, of = "Chapter") =>
  inspectorNamed(page, new RegExp(`^${of} Inspector`));
const heading = (page: Page, of?: string) =>
  inspector(page, of).getByRole("button", { name: /^Linked ideas( \(\d+\))?$/ });

/** The ideas are open, in sight, and have the focus. */
async function expectIdeas(page: Page, of?: string) {
  await expect(heading(page, of)).toHaveText(/Linked ideas \(1\)$/);
  await expect(heading(page, of)).toHaveAttribute("aria-expanded", "true");
  await expect(heading(page, of)).toBeFocused();
  await expect(heading(page, of)).toBeInViewport({ ratio: 1 });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
});

test("only the chapter with an idea of its own has it, and it leads there", async ({ page }) => {
  await openScenes(page, story());
  await expect(bulbs(page)).toHaveCount(1);
  const bulb = button(page, "Linked ideas of Arrival (1)");
  await bulb.press("Enter");
  await expectIdeas(page);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(bulb).toBeFocused();

  // Without the link it goes, and Undo brings it back.
  await bulb.click();
  await expectIdeas(page);
  await button(page, "Unlink Bells").press("Enter");
  await expect(bulbs(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("row", { name: "Rose", exact: true }).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(bulbs(page)).toHaveCount(1);
});

test("a resolved idea lights it once it is reopened", async ({ page }) => {
  await openScenes(page, story());
  await button(page, "Menu of Storm").press("Enter");
  await expect(page.getByRole("menuitem", { name: /^Linked ideas/ })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
  await inspector(page).getByRole("button", { name: "Resolved (1)" }).click();
  await button(page, "Open Frost").click();
  await inspector(page, "Idea")
    .getByRole("button", { name: /^Reopen/ })
    .click();
  await expect(button(page, "Linked ideas of Storm (1)")).toBeVisible();
});

test("in the band of the wheel it opens the ideas, and the menu does too", async ({ page }) => {
  await openScenes(page, story());
  await tab(page, "Wheel").click();
  const band = page.getByRole("toolbar", { name: /^Chapters/ });
  const arrival = band.getByRole("button", { name: "Arrival, 2 scenes, 1 linked idea" });
  await expect(arrival).toBeVisible();
  await expect(band.getByRole("button", { name: "Storm, 1 scene", exact: true })).toBeVisible();
  const order = () =>
    band.locator("[data-band]").evaluateAll((all) => all.map((each) => each.ariaLabel));
  const before = await order();
  await bulbs(page).click();
  await expectIdeas(page);
  await page.keyboard.press("Escape");
  expect(await order()).toEqual(before);

  await arrival.press("Enter");
  await page.getByRole("menuitem", { name: "Linked ideas (1)" }).press("Enter");
  await expectIdeas(page);
  await page.keyboard.press("Escape");
  await expect(arrival).toBeFocused();
});

test("Detail, List and the contents of Text have it too", async ({ page }) => {
  await openScenes(page, story());
  const bulb = button(page, "Linked ideas of Arrival (1)");
  await button(page, "Detail").click();
  await expect(bulb).toBeVisible();
  await button(page, "List").click();
  await bulb.click();
  await expectIdeas(page);
  await page.keyboard.press("Escape");
  await tab(page, "Text").click();
  await button(page, "Contents").click();
  await bulb.click();
  await expectIdeas(page);
  await expectAccessible(page);
});

test("an act of a play has it", async ({ page }) => {
  await openScenes(page, { ...story(), kind: "play" });
  await button(page, "Linked ideas of Arrival (1)").click();
  await expectIdeas(page, "Act");
  await page.keyboard.press("Escape");
  await tab(page, "Wheel").click();
  await expect(
    page.getByRole("button", { name: "Arrival, 2 scenes, 1 linked idea" }),
  ).toBeVisible();
});

test("it can be read in every skin, also in a band with a colour", async ({ page }) => {
  test.setTimeout(120_000);
  const { chapters, ...others } = story();
  await openScenes(page, {
    ...others,
    chapters: chapters.map((each) => ({ ...each, color: "#d6e4f7" })),
  });
  await tab(page, "Wheel").click();
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await choose(page, skin);
    // oxlint-disable-next-line no-await-in-loop
    await expectAccessible(page);
    // It is drawn as its edge is, which has the contrast, and not as the band.
    const inks = bulbs(page).evaluate((bulb) =>
      [...bulb.querySelectorAll("circle, path")].map((part) => getComputedStyle(part).stroke),
    );
    // oxlint-disable-next-line no-await-in-loop
    const [edge, shape] = await inks;
    expect(shape, skin).toBe(edge);
  }
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a tap leads to the ideas", async ({ page }) => {
    await openScenes(page, story());
    await page.setViewportSize({ width: 320, height: 640 });
    const bulb = button(page, "Linked ideas of Arrival (1)");
    await bulb.scrollIntoViewIfNeeded();
    await expectAccessible(page);
    await bulb.tap();
    await expectIdeas(page);
  });
});
