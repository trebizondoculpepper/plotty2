import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";

const panel = (page: Page) => page.getByRole("region", { name: "Selected", exact: true });
const lane = (page: Page, tag: string) => page.getByRole("region", { name: tag, exact: true });
const box = (page: Page, tag: string, title: string) =>
  lane(page, tag).getByRole("button", { name: new RegExp(`— ${title}`) });
const tags = (page: Page) => page.getByRole("region", { name: "Tags to show", exact: true });
const name = (page: Page, tag: string) =>
  tags(page).getByRole("button", { name: tag, exact: true });
const opener = (page: Page, words: string) => button(page, `${words} selected`);

/** The shoe is in all scenes, and the clock in all but Snow. `more` scenes come after them. */
async function open(page: Page, more = 0) {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  const link = (tag: string) => ({ tag, intensity: 1, role: "" });
  const extra = Array.from({ length: more }, (_, i) => ({
    ...story.scenes[0],
    id: `more${i}`,
    title: `A scene with quite a long title, number ${i}`,
  }));
  await openScenes(page, {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "Shoe", color: "#1565c0" },
      { ...look, id: "tclock", name: "Clock", color: "#aa3333" },
    ],
    scenes: [...story.scenes, ...extra].map((one) => ({
      ...one,
      tags: one.title === "Snow" ? [link("tshoe")] : [link("tshoe"), link("tclock")],
    })),
  });
  await view(page, "Threads").click();
}

/** From the top of the page, which a click can have scrolled. */
const topOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((part) => part.getBoundingClientRect().top + window.scrollY);

test("the charts begin close below the chapters, and never move for the selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 800 });
  await open(page);
  for (const [screen, chart] of [
    ["Threads", "[data-scene-row]"],
    ["Encounters", "[data-part='drawing']"],
  ] as const) {
    await view(page, screen).click();
    // For a screen reader it still has its heading.
    await expect(page.getByRole("heading", { level: 2, name: screen })).toHaveCount(1);
    await expect(page.getByRole("region", { name: "This view" })).toHaveCount(0);
    const chapters = await page.getByRole("region", { name: "Chapters" }).boundingBox();
    const start = await topOf(page, chart);
    expect(start - (chapters?.y ?? 0) - (chapters?.height ?? 0)).toBeLessThan(40);
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();

    await name(page, "Clock").click();
    await expect(panel(page)).toBeVisible();
    await button(page, "Close Selected").click();
    await expect(opener(page, "1 tag")).toBeVisible();
    expect(await topOf(page, chart)).toBe(start);
    expect(await height()).toBe(before);
    await opener(page, "1 tag").click();
    await button(page, "Clear selection").click();
    await expect(panel(page)).toHaveCount(0);
    expect(await height()).toBe(before);
  }
});

test("the panel lists scenes and tags, and each can be let go with the keys", async ({ page }) => {
  await open(page);
  await box(page, "Shoe", "Ash").click();
  // It opens by itself, and the focus stays in the chart.
  await expect(panel(page).getByRole("heading", { name: "Scenes (1)" })).toBeVisible();
  await expect(panel(page).getByRole("heading", { name: /^Tags/ })).toHaveCount(0);
  await expect(box(page, "Shoe", "Ash")).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await name(page, "Clock").press("Enter");
  await expectSaid(page, "3 scenes, 1 tag selected");
  const scenes = panel(page).getByRole("list", { name: "Selected scenes" });
  await expect(scenes.getByRole("listitem")).toContainText(["Ash", "Snow", "Rose"]);
  await expect(panel(page).getByRole("list", { name: "Selected tags" })).toContainText("Clock");
  await expectAccessible(page);

  await button(page, "Deselect Snow").press("Enter");
  await expect(button(page, "Deselect Rose")).toBeFocused();
  await expect(box(page, "Shoe", "Snow")).toHaveAttribute("aria-pressed", "false");
  await expectSaid(page, "2 scenes, 1 tag selected");
  await page.keyboard.press("Enter");
  await expect(button(page, "Deselect Ash")).toBeFocused();
  await page.keyboard.press("Enter");
  // The tag is left, so the panel is too.
  await expect(panel(page)).toBeFocused();
  await expect(panel(page).getByRole("heading", { name: /^Scenes/ })).toHaveCount(0);
  await button(page, "Deselect Clock").press("Enter");
  await expect(panel(page)).toHaveCount(0);
  await expect(name(page, "Clock")).toBeFocused();
  await expect(name(page, "Clock")).toHaveAttribute("aria-pressed", "false");
  await expectSaid(page, "Nothing is selected.");

  // All at once. The focus is on the last scene.
  await box(page, "Shoe", "Ash").click();
  await page.keyboard.press("Shift+ArrowRight");
  await button(page, "Clear selection").press("Enter");
  await expect(panel(page)).toHaveCount(0);
  await expect(box(page, "Shoe", "Snow")).toBeFocused();
  await expectCan(page, "Undo", false);
});

test("once it is put away it stays away until it is asked for, and the selection stays", async ({
  page,
}) => {
  await open(page);
  await box(page, "Clock", "Rose").click();
  await button(page, "Deselect Rose").focus();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(opener(page, "1 scene")).toBeFocused();
  await expect(opener(page, "1 scene")).toHaveAttribute("aria-expanded", "false");
  await expect(box(page, "Clock", "Rose")).toHaveAttribute("aria-pressed", "true");
  await expectAccessible(page);

  // Its actions are still there.
  await button(page, "Scene actions").press("Enter");
  await expect(page.getByRole("menuitem", { name: "Jotter", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button(page, "Scene actions")).toBeFocused();

  // Another selection, another view and another day don't bring it back.
  await box(page, "Clock", "Ash").click({ modifiers: ["ControlOrMeta"] });
  await expect(opener(page, "2 scenes")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: / selected$/ })).toHaveCount(0);
  await name(page, "Shoe").click();
  await view(page, "Encounters").click();
  await expect(opener(page, "1 tag")).toBeVisible();
  await page.reload();
  await view(page, "Threads").click();
  await box(page, "Clock", "Rose").click();
  await expect(opener(page, "1 scene")).toBeVisible();
  await expect(panel(page)).toHaveCount(0);

  await opener(page, "1 scene").press("Enter");
  await expect(panel(page)).toBeFocused();
  await expect(button(page, "Deselect Rose")).toBeVisible();
  // In the chart the key still lets go of the scenes, and puts nothing away.
  await box(page, "Clock", "Rose").focus();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await box(page, "Clock", "Ash").click();
  await expect(panel(page)).toBeVisible();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a long selection scrolls at the bottom of a small window", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await open(page, 20);
    await box(page, "Shoe", "Ash").tap();
    await box(page, "Shoe", "Ash").focus();
    for (let i = 0; i < 22; i++) await page.keyboard.press("Shift+ArrowRight");
    await name(page, "Clock").tap();
    const list = panel(page);
    await expect(list.getByRole("heading", { name: "Scenes (23)" })).toBeVisible();
    for (const each of ["Close Selected", "Scene actions", "Clear selection"])
      await expect(button(page, each)).toBeInViewport({ ratio: 1 });
    const box320 = await list.boundingBox();
    expect(box320?.height).toBeLessThanOrEqual(260);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
    await button(page, "Deselect A scene with quite a long title, number 9").tap();
    await expect(list.getByRole("heading", { name: "Scenes (22)" })).toBeVisible();
    await button(page, "Close Selected").tap();
    await expect(opener(page, "22 scenes, 1 tag")).toBeInViewport({ ratio: 1 });
    await expect(button(page, "Scene actions")).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await opener(page, "22 scenes, 1 tag").tap();
    await button(page, "Clear selection").tap();
    await expect(list).toHaveCount(0);
  });
});
