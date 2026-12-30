import {
  chapterBar,
  chapterBox,
  chapterChooser,
  chapterList,
  chooseChapters,
  closeChapterList,
} from "./chapterBar.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { addIdea } from "../src/model/ideas.ts";
import { hsl } from "../src/theme/colors.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const PINK = hsl(325, 72, 77);
const BLUE = hsl(215, 72, 93);

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const sheet = (page: Page) => page.getByRole("region", { name: "Colours", exact: true });
const swatch = (page: Page, name: string) => sheet(page).getByRole("button", { name, exact: true });
const pink = (page: Page) => swatch(page, "Deep pink");
const blue = (page: Page) => swatch(page, "Pale blue");
const part = (page: Page, name: string) => sheet(page).getByRole("tab", { name });
const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });
const edit = (page: Page) => page.getByRole("region", { name: "Edit scene" });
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
    // Nothing was clicked yet, so there is nothing to colour.
    await button(page, "Colour of Home").click();
    await part(page, "Scene").click();
    await expect(sheet(page)).toContainText("Click a scene to choose what to recolour");
    await expect(pink(page)).toHaveAttribute("aria-disabled", "true");
    await expectAccessible(page);
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await expect(sheet(page)).toContainText("Recolouring: Ash");
    await expect(swatch(page, "Automatic colour")).toHaveAttribute("aria-pressed", "true");
    await pink(page).click();
    await expect(pink(page)).toHaveAttribute("aria-pressed", "true");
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

    // The same colour again takes it off, and so does the button.
    await page.clock.runFor(1000);
    await pink(page).click();
    await view(page, "Scenes").click();
    await button(page, "Overview").click();
    expect(await drawn(page, '[data-scene="sash"]', "backgroundColor")).toEqual(before);
    await undo(page);
    expect(await own(page, '[data-scene="sash"]')).toBe(PINK);
    await page.clock.runFor(1000);
    await swatch(page, "Automatic colour").click();
    expect(await drawn(page, '[data-scene="sash"]', "backgroundColor")).toEqual(before);
  });

  test("all selected scenes change, or only the one whose dot is pressed", async ({ page }) => {
    await openScenes(page);
    await row(page, "Rose").click({ position: { x: 100, y: 4 } });
    // Beside the title, since a field would keep the key.
    await row(page, "Ash").click({ position: { x: 3, y: 3 }, modifiers: ["ControlOrMeta"] });
    await button(page, "Edit scene").click();
    await edit(page).getByRole("button", { name: "Colour of this scene" }).click();
    await expect(sheet(page)).toContainText("Recolouring: 2 scenes");
    await blue(page).click();
    expect(await own(page, '[data-scene="sash"]')).toBe(BLUE);
    expect(await own(page, '[data-scene="srose"]')).toBe(BLUE);
    await undo(page);
    await expect(page.locator('main [data-paint="own"]')).toHaveCount(0);

    await button(page, "Close Edit scene").click();

    // In Detail the dot of a card is about that card, whatever was clicked before.
    await button(page, "Detail").click();
    await button(page, "Colour of Snow").click();
    await expect(sheet(page)).toContainText("Recolouring: Snow");
    await pink(page).click();
    await expect(page.locator('main article[data-paint="own"]')).toHaveCount(1);
    expect(await own(page, 'article[data-scene="ssnow"]')).toBe(PINK);
  });

  test("a chapter has a colour on its tab and its headings, and its scenes don't", async ({
    page,
  }) => {
    await openScenes(page);
    await button(page, "Colour of Storm").click();
    await expect(part(page, "Chapter")).toHaveAttribute("aria-selected", "true");
    await expect(sheet(page)).toContainText("Recolouring: Storm");
    await expect(swatch(page, "No colour")).toHaveAttribute("aria-pressed", "true");
    await blue(page).click();
    const colored = chapterList(page).locator('[data-paint="own"]');
    await chapterChooser(page).click();
    await expect(colored).toHaveCount(1);
    await expectAccessible(page);
    await closeChapterList(page);
    await expect(page.locator('main [data-scene][data-paint="own"]')).toHaveCount(0);
    expect(await own(page, '[data-column="cstorm"] header')).toBe(BLUE);
    await expectAccessible(page);

    // The chapter bar chooses too, and then several can change.
    await chooseChapters(page, "Arrival");
    await expect(sheet(page)).toContainText("Recolouring: Arrival");
    await chooseChapters(page, "Arrival", "Home");
    await expect(sheet(page)).toContainText("Recolouring: 2 chapters");
    await pink(page).click();
    await chapterChooser(page).click();
    await expect(colored).toHaveCount(3);
    await chapterBox(page, "All chapters").check();
    await closeChapterList(page);
    await expect(sheet(page)).toContainText("Choose a chapter, or press");
    await button(page, "Detail").click();
    await expect(page.locator('h2[data-paint="own"]')).toHaveCount(3);
    await expectAccessible(page);
    await view(page, "Wheel").click();
    await chooseLayout(page, "By chapter");
    await expect(page.locator('h2[data-paint="own"]')).toHaveCount(3);
    await expectAccessible(page);
  });

  test("the chosen chapters get a colour from any view, with the keyboard", async ({ page }) => {
    await openScenes(page);
    await view(page, "Threads").click();
    const bar = chapterBar(page);
    const color = bar.getByRole("button", { name: "Colour", exact: true });
    await expect(color).toHaveCount(0);
    await chapterChooser(page).press("Enter");
    await expect(chapterBox(page, "All chapters")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await closeChapterList(page);
    await color.focus();
    await page.keyboard.press("Enter");
    await expect(sheet(page)).toContainText("Recolouring: Arrival");
    await expect(swatch(page, "No colour")).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(color).toBeFocused();
    await chapterChooser(page).press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Shift+Space");
    await closeChapterList(page);
    await expect(bar.getByRole("group", { name: "The chosen chapters" })).toBeVisible();
    await color.click();
    await expect(sheet(page)).toContainText("Recolouring: 2 chapters");
  });

  test("words get a colour and a highlight, and stay selected", async ({ page }) => {
    await openScenes(page, withText());
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await button(page, "Edit scene").click();
    await button(page, "Colour of the scene clicked last").click();
    await expect(part(page, "Scene")).toHaveAttribute("aria-selected", "true");
    await main(page)
      .getByText("Slow")
      .dblclick({ position: { x: 30, y: 8 } });
    await expect(part(page, "Text")).toHaveAttribute("aria-selected", "true");
    await expect(sheet(page)).toContainText("Recolouring: selected text");
    await swatch(page, "Red").click();
    await expect(main(page).locator('span[style*="color"]')).toHaveText("Slow");
    await expect(main(page)).toBeFocused();
    await expect(swatch(page, "Red")).toHaveAttribute("aria-pressed", "true");
    await swatch(page, "Teal").click();
    await expect(swatch(page, "Teal")).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => getSelection()?.toString())).toBe("Slow");
    await expectAccessible(page);
    await part(page, "Highlight").click();
    await expect(sheet(page)).toContainText("Highlighting: selected text");
    await swatch(page, "Yellow, shade 1 of 3").click();
    await expect(main(page).locator('span[style*="background-color"]')).toHaveText("Slow");
    await swatch(page, "No highlight").click();
    await expect(main(page).locator('span[style*="background-color"]')).toHaveCount(0);
    await part(page, "Text").click();
    await swatch(page, "Default").click();
    await expect(main(page).locator("span[style]")).toHaveCount(0);

    // A précis can't have highlights.
    const precis = edit(page).getByRole("textbox", { name: "Précis" });
    await precis.click();
    await page.keyboard.type("Fog");
    await page.keyboard.press("ControlOrMeta+a");
    await part(page, "Highlight").click();
    await expect(sheet(page)).toContainText("Select words in a main text to highlight them");
    await button(page, "Close Edit scene").click();
    await row(page, "Snow").click({ position: { x: 100, y: 4 } });
    await expect(sheet(page)).toContainText("Recolouring: Snow");
  });

  test("A in the tools opens the window for its words, also with the keyboard", async ({
    page,
  }) => {
    await openScenes(page, withText());
    await row(page, "Ash").click({ position: { x: 100, y: 4 } });
    await button(page, "Edit scene").click();
    await main(page)
      .getByText("Slow")
      .dblclick({ position: { x: 30, y: 8 } });
    const tool = edit(page)
      .getByRole("toolbar", { name: "Format of Main text" })
      .getByRole("button", { name: "A, colours" });
    await tool.click();
    await expect(sheet(page)).toContainText("Recolouring: selected text");
    await expect(main(page)).toBeFocused();
    await button(page, "Close Colours").click();
    await expect(sheet(page)).toHaveCount(0);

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
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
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
    await selected.getByRole("button", { name: "Colour", exact: true }).click();
    await expect(part(page, "Idea")).toHaveAttribute("aria-selected", "true");
    await expect(sheet(page)).toContainText("Recolouring: 1 idea");
    await button(page, "Close Colours").click();
    await expect(selected.getByRole("button", { name: "Colour", exact: true })).toBeFocused();
    await idea("Lamp").click({ modifiers: ["Shift"] });
    await selected.getByRole("button", { name: "Colour", exact: true }).click();
    await expect(sheet(page)).toContainText("Recolouring: 2 ideas");
    await pink(page).click();
    await expect(page.locator('.react-flow__node [data-paint="own"]')).toHaveCount(2);
    await expectAccessible(page);
    await undo(page);
    await expect(page.locator('.react-flow__node [data-paint="own"]')).toHaveCount(0);
  });

  test("the window and the colours are there after a reload", async ({ page }) => {
    await openScenes(page);
    await button(page, "Colour of Home").click();
    await pink(page).click();
    await page.clock.runFor(3000);
    await expectAutosaved(page);
    await page.reload();
    await expect(sheet(page)).toBeVisible();
    await chapterChooser(page).click();
    await expect(page.locator('[data-chapter="chome"]')).toHaveAttribute("data-paint", "own");
    await closeChapterList(page);
    // Nothing on this page opened it, so the focus can't go back there.
    await button(page, "Close Colours").click();
    await expect(view(page, "Scenes")).toBeFocused();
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
    await openScenes(page);
    await button(page, "Detail").tap();
    await button(page, "Colour of Ash").tap();
    await expect(sheet(page)).toContainText("Recolouring: Ash");
    await expectAccessible(page);
    await pink(page).tap();
    expect(await own(page, 'article[data-scene="sash"]')).toBe(PINK);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
