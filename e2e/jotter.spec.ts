import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const jotter = (page: Page) => page.getByRole("region", { name: "Jotter", exact: true });
const field = (page: Page) => jotter(page).getByRole("textbox", { name: "Jotter notes" });
const tab = (page: Page, name: string) => jotter(page).getByRole("button", { name, exact: true });
const about = (page: Page) => jotter(page).getByRole("heading", { level: 3 });
const scene = (page: Page, id: string) => page.locator(`[data-scene="${id}"]`).first();
const chapter = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Chapters", exact: true })
    .getByRole("button", { name, exact: true });

async function write(page: Page, words: string) {
  await field(page).click();
  await page.keyboard.type(words);
  // The next change is a step of its own for Undo.
  await page.clock.runFor(1000);
}

// Tall enough for the window to leave the scenes free.
test.use({ viewport: { width: 1400, height: 1300 } });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

test("notes on the book, a chapter and a scene are apart, and come back", async ({ page }) => {
  await openScenes(page);
  await button(page, "Jotter").click();
  await expect(tab(page, "Book")).toHaveAttribute("aria-pressed", "true");
  await expect(about(page)).toHaveText("Cinder");
  await expect(tab(page, "Scene")).toHaveAttribute("aria-disabled", "true");
  // It is off, so the test has to insist.
  await tab(page, "Scene").click({ force: true });
  await expect(jotter(page).getByText("Click a scene first")).toBeVisible();
  await tab(page, "Chapter").click({ force: true });
  await expect(jotter(page).getByText("Select a chapter tab or click a scene first")).toBeVisible();
  await expectAccessible(page);
  await write(page, "Slower");

  await chapter(page, "Storm").click();
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveText("");
  await write(page, "Thunder");
  await scene(page, "srose").click();
  await expect(about(page)).toHaveText("Rose");
  await write(page, "Thorns");
  await expectAccessible(page);

  await page.reload();
  // It was open, and then doesn't take the focus.
  await expect(about(page)).toHaveText("Cinder");
  await expect(field(page)).toHaveText("Slower");
  await expect(field(page)).not.toBeFocused();
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "srose").click();
  await expect(field(page)).toHaveText("Thorns");
  await tab(page, "Chapter").click();
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveText("Thunder");
});

test("it follows each click on another scene, and a tab holds until then", async ({ page }) => {
  await openScenes(page);
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await expect(about(page)).toHaveText("Ash");
  await scene(page, "ssnow").click();
  await expect(about(page)).toHaveText("Snow");
  await tab(page, "Book").click();
  await scene(page, "ssnow").click();
  await page.getByRole("tab", { name: "Threads" }).click();
  await expect(about(page)).toHaveText("Cinder");
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "sash").click();
  await expect(about(page)).toHaveText("Ash");
  await tab(page, "Book").click();
  await chapter(page, "Arrival").click();
  await expect(about(page)).toHaveText("Ash");
  // One that is unplaced has no chapter.
  await chapter(page, "All").click();
  await scene(page, "sfog").click();
  await expect(tab(page, "Chapter")).toHaveAttribute("aria-disabled", "true");
});

test("what is typed is one step for Undo, and shows on the scene's card", async ({ page }) => {
  await openScenes(page);
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await write(page, "See https://example.org/a.");
  await chooseInMenu(page, "Undo");
  await expect(field(page)).toHaveText("");
  await chooseInMenu(page, "Redo");
  await expect(field(page)).toHaveText("See https://example.org/a.");
  await button(page, "Detail").click();
  await page.getByRole("button", { name: "Jotter, has notes" }).first().click();
  await expect(page.getByRole("link", { name: "example.org/a", exact: true })).toHaveAttribute(
    "href",
    "https://example.org/a",
  );
});

test("the window moves, changes size, collapses and stays that way", async ({ page }) => {
  await openScenes(page);
  await button(page, "Jotter").click();
  const box = async () => (await jotter(page).boundingBox())!;
  expect(await box()).toMatchObject({ x: 16, width: 310, height: 330 });
  await jotter(page).getByRole("button", { name: "JOTTER", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await jotter(page).getByRole("button", { name: "Size of Jotter" }).focus();
  await page.keyboard.press("ArrowRight");
  expect(await box()).toMatchObject({ x: 36, width: 330, height: 330 });
  for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowRight");
  expect((await box()).width).toBe(720);

  await tab(page, "Book").click();
  await jotter(page).getByRole("button", { name: "Collapse Jotter" }).click();
  await expect(field(page)).toBeHidden();
  expect((await box()).height).toBeLessThan(60);
  await expectAccessible(page);
  await page.clock.runFor(1000);
  await page.reload();
  await expect(field(page)).toBeHidden();
  expect(await box()).toMatchObject({ x: 36, width: 720 });
  await jotter(page).getByRole("button", { name: "Open Jotter again" }).click();
  await expect(field(page)).toBeVisible();
  await field(page).click();
  await page.keyboard.press("Escape");
  await expect(jotter(page)).toHaveCount(0);
  await expect(button(page, "Jotter")).toBeFocused();

  // The same in the texts of Edit scene.
  await page.getByRole("tab", { name: "Scenes" }).click();
  await scene(page, "sash").click();
  await button(page, "Edit scene").click();
  const editor = page.getByRole("region", { name: "Edit scene" });
  await editor.getByRole("textbox", { name: "Précis" }).click();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
});

test("a chapter's wheel opens it at the chapter, and shows that there are notes", async ({
  page,
}) => {
  const story = example();
  const chapters = story.chapters.map((each) =>
    each.id === "cstorm" ? { ...each, notes: "<p>Thunder</p>" } : each,
  );
  await openScenes(page, { ...story, chapters });
  await scene(page, "sash").click();
  await button(page, "Jotter").click();
  await jotter(page).getByRole("button", { name: "Collapse Jotter" }).click();
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseLayout(page, "By chapter");
  await expect(button(page, "Jotter of Arrival")).toHaveText("Jotter");
  const storm = button(page, "Jotter of Storm, has notes");
  await expect(storm).toHaveText("● Jotter");
  await storm.click();
  await expect(about(page)).toHaveText("Storm");
  await expect(field(page)).toHaveText("Thunder");
  await expectAccessible(page);
  await tab(page, "Scene").click();
  await expect(about(page)).toHaveText("Ash");
  await tab(page, "Chapter").click();
  await expect(about(page)).toHaveText("Storm");
});

test("a saved file has the notes on the book", async ({ page }) => {
  await openScenes(page, { ...example(), notes: "<p>Slower</p>" });
  await button(page, "Jotter").click();
  await expect(field(page)).toHaveText("Slower");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("it fits, and is written in by touch", async ({ page }) => {
    await openScenes(page);
    await button(page, "Jotter").tap();
    await field(page).tap();
    await page.keyboard.type("Slower");
    await expect(field(page)).toHaveText("Slower");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
