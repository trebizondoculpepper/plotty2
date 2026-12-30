import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const chapter = (page: Page, name: string) =>
  page
    .getByRole("region", { name: "Chapters", exact: true })
    .getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name });
const bar = (page: Page) => page.getByText(/^Total /);
const topOf = async (page: Page, words: string) =>
  Math.round((await book(page).getByText(words).boundingBox())?.y ?? NaN);

const scene = (title: string, inChapter: string | null, words: Partial<Scene> = {}): Scene => ({
  id: `s${title.toLowerCase()}`,
  chapter: inChapter,
  title,
  prompt: "",
  precis: "",
  text: "",
  notes: "",
  tags: [],
  color: null,
  stamps: [],
  importance: 2,
  target: null,
  ...words,
});

const LINES = Array.from({ length: 40 }, (_, i) => `<p>Night line ${i + 1} goes on.</p>`).join("");

function example(): Story {
  return {
    ...newStory("Cinder"),
    chapters: ["Arrival", "Storm", "Home"].map((title) => ({
      id: `c${title.toLowerCase()}`,
      color: null,
      title,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival", { text: "<p>She sweeps the <b>ash</b>.</p><p>It snows.</p>" }),
      scene("Snow", "carrival", { precis: "<p>A letter comes.</p>" }),
      scene("Blank", "carrival"),
      scene("Rose", "carrival", { text: LINES }),
      scene("Rain", "cstorm", { text: "<p>Rain on the road.</p>" }),
      scene("Fog", null, { text: "<p>Nowhere yet.</p>" }),
    ],
  };
}

async function open(page: Page, story = example()) {
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(writeStory(story));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle("Plotty: Cinder");
  await closeAutosaveNews(page);
}

test("the scenes read as one text, with only titles of chapters and breaks", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText(["Arrival", "Storm"]);
  await expect(book(page).locator("p").first()).toHaveText("She sweeps the ash.");
  await expect(book(page).locator("[data-precis=true]")).toHaveText("A letter comes.");
  await expect(book(page).getByRole("separator")).toHaveCount(2);
  await expect(book(page)).not.toContainText("Nowhere yet.");
  await expect(bar(page)).toHaveText("Total 210 words");
  await expect(page.getByText("1 unplaced scene isn’t part of it")).toBeVisible();
  await expectAccessible(page);
  await chapter(page, "Storm").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText(["Storm"]);
  await expect(bar(page)).toHaveText("Total 4 words");
});

test("the bar goes when reading on, and comes back", async ({ page }) => {
  await open(page);
  await tab(page, "Text").click();
  await page.mouse.move(640, 500);
  await page.mouse.wheel(0, 600);
  await expect(bar(page)).not.toBeVisible();
  await page.mouse.wheel(0, -100);
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toBeInViewport();
});

test("a scene's title and Edit show in the margin or with Tab, and open the scene", async ({
  page,
}) => {
  await open(page);
  await tab(page, "Text").click();
  const edit = button(page, "Edit Ash");
  const shown = () => edit.evaluate((element) => getComputedStyle(element.parentElement!).opacity);
  expect(await shown()).toBe("0");
  const words = await book(page).getByText("She sweeps").boundingBox();
  if (!words) throw new Error("Not on the page");
  await page.mouse.move(words.x - 60, words.y + 10);
  await expect.poll(shown).toBe("1");
  await page.mouse.move(words.x + 60, words.y + 10);
  await expect.poll(shown).toBe("0");
  await edit.focus();
  await expect.poll(shown).toBe("1");
  await page.keyboard.press("Enter");
  const title = page.getByRole("textbox", { name: "Title", exact: true });
  await expect(title).toHaveValue("Ash");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
  // Keys that change scenes elsewhere do nothing here.
  await page.keyboard.press("Delete");
  await page.keyboard.press("u");
  await expect(book(page)).toContainText("She sweeps");
  await book(page).getByText("A letter comes.").dblclick();
  await expect(title).toHaveValue("Snow");
});

test("what is written in Edit scene is in the text at once, and the reader keeps the place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 700 });
  await open(page);
  await tab(page, "Text").click();
  await button(page, "Edit Ash").focus();
  await page.keyboard.press("Enter");
  await page.mouse.move(1300, 500);
  await page.mouse.wheel(0, 900);
  await expect(book(page).getByText("Night line 20 ")).toBeInViewport();
  const before = await topOf(page, "Night line 20 ");
  const writing = page.getByRole("textbox", { name: "Main text", exact: true });
  await writing.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  for (const words of ["First.", "Then.", "And then."]) {
    await page.keyboard.type(words);
    await page.keyboard.press("Enter");
  }
  await expect(book(page).locator("p").first()).toHaveText("First.");
  await expect
    .poll(async () => Math.abs((await topOf(page, "Night line 20 ")) - before))
    .toBeLessThanOrEqual(1);
  // Also when the scene that is being read changes above the line.
  await button(page, "Edit Rose").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("Rose");
  const again = await topOf(page, "Night line 20 ");
  await writing.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("Late.");
  await page.keyboard.press("Enter");
  await expect(book(page).getByText("Late.")).toBeAttached();
  await expect
    .poll(async () => Math.abs((await topOf(page, "Night line 20 ")) - again))
    .toBeLessThanOrEqual(1);
});

test("it opens at the scene that was last clicked, and follows a move", async ({ page }) => {
  await open(page);
  await tab(page, "Scenes").click();
  await page.getByRole("row", { name: "Rain" }).click({ position: { x: 4, y: 4 } });
  await tab(page, "Text").click();
  await expect(book(page).getByText("Rain on the road.")).toBeInViewport();
  await expect(book(page).getByText("She sweeps")).not.toBeInViewport();
  await tab(page, "Scenes").click();
  await page.getByRole("row", { name: "Rain" }).focus();
  await page.getByRole("row", { name: "Rain" }).click({ position: { x: 4, y: 4 } });
  await page.keyboard.press("u");
  await tab(page, "Text").click();
  await expect(book(page).getByRole("heading", { level: 2 })).toHaveText(["Arrival"]);
});

test("with nothing to read it offers a scene to write", async ({ page }) => {
  await openBlank(page);
  await tab(page, "Text").click();
  await expect(page.getByText("Nothing to read yet.")).toBeVisible();
  await expectAccessible(page);
  await button(page, "+ Add scene").click();
  await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("New Card");
  await page.getByRole("textbox", { name: "Précis", exact: true }).fill("She leaves.");
  await expect(book(page)).toContainText("She leaves.");
});

test("a story of 300,000 words opens and follows typing without a delay", async ({ page }) => {
  test.slow();
  const words = `<p>${"She goes on through the long night and the snow. ".repeat(6).trim()}</p>`;
  const chapters = Array.from({ length: 60 }, (_, i) => ({
    id: `c${i}`,
    color: null,
    title: `Part ${i}`,
    notes: "",
  }));
  const scenes = Array.from({ length: 1000 }, (_, i) =>
    scene(`N${i}`, `c${Math.floor((i * 60) / 1000)}`, { text: words.repeat(5) }),
  );
  await open(page, { ...newStory("Cinder"), chapters, scenes });
  const start = Date.now();
  await tab(page, "Text").click();
  await expect(book(page)).toBeVisible();
  const opened = Date.now() - start;
  await button(page, "Contents").click();
  await expect(page.getByRole("navigation").getByRole("listitem")).toHaveCount(1000);
  await button(page, "Edit N0").focus();
  await page.keyboard.press("Enter");
  await page.getByRole("textbox", { name: "Précis", exact: true }).focus();
  const typing = Date.now();
  await page.keyboard.type("twenty letters here.");
  await expect(page.getByRole("textbox", { name: "Précis", exact: true })).toHaveText(
    "twenty letters here.",
  );
  const perKey = (Date.now() - typing) / 20;
  expect(opened).toBeLessThan(3000);
  expect(perKey).toBeLessThan(200);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a tap on a scene shows its title and Edit, and another hides them", async ({ page }) => {
    await open(page);
    await tab(page, "Text").click();
    const edit = button(page, "Edit Ash");
    const shown = () =>
      edit.evaluate((element) => getComputedStyle(element.parentElement!).opacity);
    expect(await shown()).toBe("0");
    const words = book(page).getByText("She sweeps");
    await words.tap();
    await expect.poll(shown).toBe("1");
    await expect(edit).toBeInViewport();
    await expectAccessible(page);
    // Two quick taps on the same words would open the scene.
    await book(page).getByText("It snows.").tap();
    await expect.poll(shown).toBe("0");
    const isWide = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(isWide).toBe(false);
    await words.tap();
    await edit.tap();
    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue("Ash");
  });
});
