import { chapterChooser, chapterList, closeChapterList } from "./chapterBar.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { addIdea } from "../src/model/ideas.ts";
import { hsl } from "../src/theme/colors.ts";
import { expectAccessible } from "./accessible.ts";
import { inspectIdea } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { pick, picker } from "./picker.ts";

const PINK = hsl(325, 72, 77);
const BLUE = hsl(215, 72, 93);
const PINK_NAME = "Deep pink";
const BLUE_NAME = "Pale blue";
const TEXT_COLOR = "Text colour of the selected words";
const HIGHLIGHT = "Highlight of the selected words";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const swatch = (page: Page, name: string) =>
  page.getByRole("dialog").getByRole("button", { name, exact: true });
const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });
const edit = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const main = (page: Page) => edit(page).getByRole("textbox", { name: "Main text" });
const undo = (page: Page) => chooseInMenu(page, "Undo");
const own = (page: Page, place: string) =>
  page.locator(place).evaluate((element: HTMLElement) => element.style.getPropertyValue("--own"));

/** What the browser draws, as red, green and blue. */
const drawn = (page: Page, place: string, what: "backgroundColor" | "borderTopColor" | "fill") =>
  page.locator(place).evaluate((element, which) => {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("No canvas");
    context.fillStyle = getComputedStyle(element)[which];
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, what);
const channels = (color: string, times = 1) =>
  [1, 3, 5].map((at) => Math.round(Number.parseInt(color.slice(at, at + 2), 16) * times));

function expectNear(found: readonly number[], wanted: readonly number[]) {
  found.forEach((value, i) => expect(Math.abs(value - wanted[i])).toBeLessThanOrEqual(1));
}

function withText(): Story {
  const story = example();
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "sash" ? { ...scene, text: "<p>Slow fog came.</p>" } : scene,
    ),
  };
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 1000 });
    await page.clock.install();
  });

  test("a scene gets a colour that shows in every view, and goes back to its own", async ({
    page,
  }) => {
    await openScenes(page);
    const before = await drawn(page, '[data-scene="sash"]', "backgroundColor");
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    const dot = button(page, "Colour of the scene clicked last");
    await dot.click();
    await expect(swatch(page, "Automatic colour")).toHaveAttribute("aria-pressed", "true");
    await expectAccessible(page);
    await pick(page, "Colour of Ash", PINK_NAME);
    expectNear(await drawn(page, '[data-scene="sash"]', "backgroundColor"), channels(PINK));
    await row(page, "Snow").click({ position: { x: 100, y: 4 } });
    expectNear(await drawn(page, '[data-scene="sash"]', "borderTopColor"), channels(PINK, 0.7));
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await expectAccessible(page);

    await button(page, "Detail").click();
    expectNear(await drawn(page, 'article[data-scene="sash"]', "backgroundColor"), channels(PINK));
    await expectAccessible(page);
    await view(page, "Wheel").click();
    expectNear(await drawn(page, 'g[data-scene="sash"] > path', "fill"), channels(PINK));
    await chooseLayout(page, "By chapter");
    expectNear(await drawn(page, 'g[data-scene="sash"] > path', "fill"), channels(PINK));
    await expectAccessible(page);

    await page.clock.runFor(1000);
    await view(page, "Scenes").click();
    await button(page, "Overview").click();
    await dot.click();
    await expect(swatch(page, PINK_NAME)).toHaveAttribute("aria-pressed", "true");
    // The one that is on stays on.
    await pick(page, "Colour of Ash", PINK_NAME);
    expect(await own(page, '[data-scene="sash"]')).toBe(PINK);
    await dot.click();
    await pick(page, "Colour of Ash", "Automatic colour");
    expect(await drawn(page, '[data-scene="sash"]', "backgroundColor")).toEqual(before);
    await undo(page);
    expect(await own(page, '[data-scene="sash"]')).toBe(PINK);
  });

  test("a dot changes its own scene, and the button for the selection all of it", async ({
    page,
  }) => {
    await openScenes(page);
    await row(page, "Rose").click({ position: { x: 100, y: 4 } });
    // Beside the title, since a field would keep the key.
    await row(page, "Ash").click({ position: { x: 3, y: 3 }, modifiers: ["ControlOrMeta"] });
    await button(page, "Scene Inspector").click();
    await edit(page).getByRole("button", { name: "Colour of this scene" }).click();
    await pick(page, "Colour of Ash", BLUE_NAME);
    expect(await own(page, '[data-scene="sash"]')).toBe(BLUE);
    await expect(page.locator('main [data-scene][data-paint="own"]')).toHaveCount(1);
    await expect(page.locator('main [aria-selected="true"][data-scene]')).toHaveCount(2);
    await page.clock.runFor(1000);

    await button(page, "Colour 2 scenes").click();
    // They differ, so none is on.
    await expect(picker(page, "Colour of 2 scenes").locator('[aria-pressed="true"]')).toHaveCount(
      0,
    );
    await expect(swatch(page, "Automatic colour")).toBeFocused();
    await expectAccessible(page);
    await pick(page, "Colour of 2 scenes", PINK_NAME);
    expect(await own(page, '[data-scene="sash"]')).toBe(PINK);
    expect(await own(page, '[data-scene="srose"]')).toBe(PINK);
    await undo(page);
    expect(await own(page, '[data-scene="sash"]')).toBe(BLUE);
    expect(await own(page, '[data-scene="srose"]')).toBe("");
    await button(page, "Close Scene Inspector").click();

    // In Detail the dot of a card is about that card, and doesn't make it the one clicked last.
    await button(page, "Detail").click();
    await button(page, "Colour of Snow").click();
    await pick(page, "Colour of Snow", PINK_NAME);
    await expect(button(page, "Colour of Snow")).toBeFocused();
    expect(await own(page, 'article[data-scene="ssnow"]')).toBe(PINK);
    await expect(page.locator('main article[data-paint="own"]')).toHaveCount(2);
  });

  test("a click or Escape outside changes nothing, and two Inspectors keep their own", async ({
    page,
  }) => {
    await openScenes(page);
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    const dot = button(page, "Colour of the scene clicked last");
    await dot.click();
    await page.mouse.click(700, 900);
    await expect(picker(page, "Colour of Ash")).toHaveCount(0);
    await expect(dot).toBeFocused();
    await button(page, "Scene Inspector").click();
    const own = edit(page).getByRole("button", { name: "Colour of this scene" });
    await own.press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(picker(page, "Colour of Ash")).toHaveCount(0);
    await expect(own).toBeFocused();
    await expect(edit(page)).toBeVisible();
    await expectCan(page, "Undo", false);
  });

  test("a chapter has a colour on its tab and its headings, and its scenes don't", async ({
    page,
  }) => {
    await openScenes(page);
    await button(page, "Colour of Storm").click();
    await expect(swatch(page, "No colour")).toHaveAttribute("aria-pressed", "true");
    await pick(page, "Colour of Storm", BLUE_NAME);
    const colored = chapterList(page).locator('[data-paint="own"]');
    await chapterChooser(page).click();
    await expect(colored).toHaveCount(1);
    await expectAccessible(page);
    await closeChapterList(page);
    await expect(page.locator('main [data-scene][data-paint="own"]')).toHaveCount(0);
    expect(await own(page, '[data-column="cstorm"] header')).toBe(BLUE);
    await expectAccessible(page);

    for (const name of ["Arrival", "Home"]) {
      await button(page, `Colour of ${name}`).click();
      await pick(page, `Colour of ${name}`, PINK_NAME);
    }
    await button(page, "Detail").click();
    await expect(page.locator('[data-paint="own"]:is(h2, :has(> h2))')).toHaveCount(3);
    await expectAccessible(page);
    await view(page, "Wheel").click();
    await chooseLayout(page, "By chapter");
    await expect(page.locator('[data-paint="own"]:is(h2, :has(> h2))')).toHaveCount(3);
    await expectAccessible(page);
  });

  test("words get a colour and a highlight, and stay selected", async ({ page }) => {
    await openScenes(page, withText());
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await button(page, "Scene Inspector").click();
    const tool = (name: string) =>
      edit(page)
        .getByRole("toolbar", { name: "Format of Main text" })
        .getByRole("button", { name, exact: true });
    const selection = () => page.evaluate(() => getSelection()?.toString());
    await main(page).click();
    await page.keyboard.press("ControlOrMeta+ArrowUp");
    await page.keyboard.press("Home");
    await tool("Text colour").click();
    await expect(edit(page)).toContainText("Select some words first");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await main(page)
      .getByText("Slow")
      .dblclick({ position: { x: 30, y: 8 } });
    await tool("Text colour").click();
    const marked = () =>
      page.evaluate(() => [...(CSS.highlights.get("words-to-color") ?? [])].map(String));
    expect(await marked()).toEqual(["Slow"]);
    await expectAccessible(page);
    await pick(page, TEXT_COLOR, "Red");
    expect(await marked()).toEqual([]);
    await expect(main(page).locator('span[style*="color"]')).toHaveText("Slow");
    await expect(main(page)).toBeFocused();
    await expect.poll(selection).toBe("Slow");
    await tool("Text colour").click();
    await expect(swatch(page, "Red")).toBeFocused();
    await pick(page, TEXT_COLOR, "Teal");
    await tool("Highlight").click();
    await expectAccessible(page);
    await pick(page, HIGHLIGHT, "Yellow, shade 1 of 3");
    await expect(main(page).locator('span[style*="background-color"]')).toHaveText("Slow");
    await expect.poll(selection).toBe("Slow");
    await tool("Highlight").click();
    await pick(page, HIGHLIGHT, "No highlight");
    await expect(main(page).locator('span[style*="background-color"]')).toHaveCount(0);
    await expect(main(page).locator('span[style*="color"]')).toHaveText("Slow");
    await tool("Text colour").click();
    await pick(page, TEXT_COLOR, "Default");
    await expect(main(page).locator("span[style]")).toHaveCount(0);
    // What is typed now takes the place of the words that are still selected.
    await expect(main(page)).toBeFocused();
    await expect.poll(selection).toBe("Slow");
    await page.keyboard.type("Thick");
    await expect(main(page)).toHaveText("Thick fog came.");

    // A précis can't have highlights.
    const precis = edit(page).getByRole("toolbar", { name: "Format of Précis" });
    await expect(precis.getByRole("button", { name: "Text colour" })).toHaveCount(1);
    await expect(precis.getByRole("button", { name: "Highlight" })).toHaveCount(0);
  });

  test("words are coloured with the keys alone", async ({ page }) => {
    await openScenes(page, withText());
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await button(page, "Scene Inspector").click();
    await main(page)
      .getByText("Slow")
      .dblclick({ position: { x: 30, y: 8 } });
    const tool = edit(page)
      .getByRole("toolbar", { name: "Format of Main text" })
      .getByRole("button", { name: "Text colour" });
    await tool.focus();
    await page.keyboard.press("Enter");
    await expect(swatch(page, "Default")).toBeFocused();
    await swatch(page, "Grey").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect(swatch(page, "Orange, shade 2 of 5")).toBeFocused();
    await page.keyboard.press("End");
    await expect(swatch(page, "Grey, shade 2 of 5")).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(main(page).locator('span[style*="color"]')).toHaveText("Slow");
    await expect(picker(page, TEXT_COLOR)).toHaveCount(0);
    await expect(tool).toBeFocused();
    await expect(edit(page)).toBeVisible();
  });

  test("selected ideas get a colour, and keep it when they are used", async ({ page }) => {
    let story = example();
    for (const text of ["Moth", "Lamp"]) {
      const added = addIdea(story, text, "place");
      if (added.ok) story = added.story;
    }
    await openScenes(page, story);
    await view(page, "Ideas").click();
    const idea = (name: string) => page.locator(".react-flow__node").filter({ hasText: name });
    const selected = page.getByRole("region", { name: "Selected ideas" });
    await idea("Moth").click();
    await inspectIdea(page, idea("Moth"));
    await button(page, "Colour").click();
    await expect(picker(page, "Colour of Moth")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Colour")).toBeFocused();
    await idea("Lamp").click({ modifiers: ["Shift"] });
    await selected.getByRole("button", { name: "Colour", exact: true }).click();
    await pick(page, "Colour of 2 ideas", PINK_NAME);
    await expect(page.locator('.react-flow__node [data-paint="own"]')).toHaveCount(2);
    await expectAccessible(page);
    await undo(page);
    await expect(page.locator('.react-flow__node [data-paint="own"]')).toHaveCount(0);
  });

  test("a dark colour in a file is shown pale enough to read on", async ({ page }) => {
    const story = example();
    const colors = ["#200040", "#00ff00", "#000000", "#0000ff"] as const;
    await openScenes(page, {
      ...story,
      scenes: story.scenes.map((scene, i) => ({ ...scene, color: colors[i % 4] })),
      chapters: story.chapters.map((chapter, i) => ({ ...chapter, color: colors[i] })),
    });
    await expectAccessible(page);
    await button(page, "Detail").click();
    await expectAccessible(page);
    await view(page, "Wheel").click();
    await expectAccessible(page);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger chooses a colour", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openScenes(page);
    await button(page, "Detail").tap();
    await button(page, "Colour of Ash").tap();
    await expect(picker(page, "Colour of Ash")).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await swatch(page, PINK_NAME).tap();
    expect(await own(page, 'article[data-scene="sash"]')).toBe(PINK);
    await expect(picker(page, "Colour of Ash")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
