import { expect, test, type Locator, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { openBlank } from "./open.ts";

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const column = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`^${name} \\(`) });
const card = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const title = (page: Page, name: string) =>
  page.getByRole("textbox", { name: `Title of ${name}`, exact: true });
const grip = (within: Locator) => within.getByTitle("Drag to move").first();
const heading = (page: Page, name: string) => column(page, name).locator("h2");

async function expectCards(page: Page, name: string, ...titles: string[]) {
  await expect(heading(page, name)).toHaveText(`${name} (${titles.length})`);
  const cards = column(page, name).getByRole("row");
  await expect(cards).toHaveCount(titles.length);
  for (const [i, each] of titles.entries()) await expect(cards.nth(i)).toHaveAccessibleName(each);
}

/** Drops something on a part of something else, given as shares of its width and height. */
async function drag(page: Page, from: Locator, onto: Locator, across = 0.5, down = 0.5) {
  const [start, end] = [await from.boundingBox(), await onto.boundingBox()];
  if (!start || !end) throw new Error("Not on the page");
  const [x, y] = [end.x + end.width * across, end.y + end.height * down];
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 10, start.y + start.height / 2 + 10);
  await page.mouse.move((start.x + x) / 2, (start.y + y) / 2);
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.up();
}

/** Arrival has Ash and Snow, Storm has Rose, Home is empty, and Fog and Mist are unplaced. */
function example(...more: string[]): Story {
  const blank = newStory("Cinder");
  const rest = { prompt: "", precis: "", text: "", notes: "", tags: [] };
  const scene = (name: string, chapter: string | null): Scene => ({
    ...rest,
    id: `s${name.toLowerCase()}`,
    chapter,
    title: name,
  });
  return {
    ...blank,
    chapters: ["Arrival", "Storm", "Home", ...more].map((name) => ({
      id: `c${name.toLowerCase()}`,
      title: name,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival"),
      scene("Snow", "carrival"),
      scene("Rose", "cstorm"),
      scene("Fog", null),
      scene("Mist", null),
    ],
  };
}

async function open(page: Page, story = example()) {
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Load story").click();
  const buffer = Buffer.from(writeStory(story));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await expect(page).toHaveTitle("Cinder — Plotty");
  await button(page, "Got it").click();
  await page.getByRole("tab", { name: "Scenes" }).click();
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await open(page);
  });

  test("each chapter has a column, and the unplaced scenes have the last", async ({ page }) => {
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expectCards(page, "Storm", "Rose");
    await expectCards(page, "Home");
    await expect(column(page, "Home")).toContainText("No cards");
    await expectCards(page, "Unplaced", "Fog", "Mist");
    await expectAccessible(page);
  });

  test("a scene is added where the button is, and its title is ready to be typed", async ({
    page,
  }) => {
    await button(page, "Add a scene before Snow").click();
    await expect(title(page, "New Card")).toBeFocused();
    await page.keyboard.type("Ember");
    await page.keyboard.press("Enter");
    await expect(card(page, "Ember")).toBeFocused();
    await expect(card(page, "Ember")).toHaveAttribute("aria-selected", "true");
    await expectCards(page, "Arrival", "Ash", "Ember", "Snow");
    await column(page, "Home").getByRole("button", { name: "Add a scene at the end" }).click();
    await expectCards(page, "Home", "New Card");
    await button(page, "Add a scene before Fog").click();
    await expectCards(page, "Unplaced", "New Card", "Fog", "Mist");
  });

  test("a scene is moved within a chapter, to another and out of all", async ({ page }) => {
    await drag(page, grip(card(page, "Snow")), card(page, "Ash"), 0.5, 0.2);
    await expectCards(page, "Arrival", "Snow", "Ash");
    await drag(page, grip(card(page, "Fog")), card(page, "Rose"), 0.5, 0.8);
    await expectCards(page, "Storm", "Rose", "Fog");
    await expectCards(page, "Unplaced", "Mist");
    await drag(page, grip(card(page, "Rose")), column(page, "Unplaced"), 0.5, 0.8);
    await expectCards(page, "Unplaced", "Mist", "Rose");
    await expectCards(page, "Storm", "Fog");
    await drag(page, grip(card(page, "Snow")), column(page, "Home"), 0.5, 0.8);
    await expectCards(page, "Home", "Snow");
    // An unplaced scene is in no chapter.
    await card(page, "Rose").press("Enter");
    const place = page.getByRole("combobox", { name: "Chapter", exact: true });
    await expect(place).toHaveValue("");
    // The window covers it.
    await card(page, "Fog").dispatchEvent("click");
    await expect(place).toHaveValue("cstorm");
  });

  test("the keys move a scene through the chapters, and out of them", async ({ page }) => {
    await card(page, "Snow").click({ position: { x: 4, y: 4 } });
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await expectCards(page, "Storm", "Rose", "Snow");
    await expect(card(page, "Snow")).toBeFocused();
    await page.keyboard.press("u");
    await expectCards(page, "Unplaced", "Fog", "Mist", "Snow");
    // In a title the same key is a letter.
    await title(page, "Rose").focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("u");
    await expectCards(page, "Storm", "u");
  });

  test("a folded chapter takes a scene at its end and stays folded", async ({ page }) => {
    await heading(page, "Arrival").getByRole("button").click();
    await expect(card(page, "Ash")).toHaveCount(0);
    await expect(heading(page, "Arrival")).toHaveText("Arrival (2)");
    expect((await column(page, "Arrival").boundingBox())?.width).toBe(40);
    await drag(page, grip(card(page, "Rose")), column(page, "Arrival"));
    await expect(heading(page, "Arrival")).toHaveText("Arrival (3)");
    await expect(card(page, "Rose")).toHaveCount(0);
    await heading(page, "Arrival").getByRole("button").click();
    await expectCards(page, "Arrival", "Ash", "Snow", "Rose");
  });

  test("a chapter is moved by its grip or with the keys, also when it is folded", async ({
    page,
  }) => {
    const order = async (...names: string[]) => {
      await expect(page.locator("[data-column] h2")).toHaveText(names);
    };
    await drag(page, grip(column(page, "Arrival")), column(page, "Home"), 0.8);
    await order("Storm (1)", "Home (0)", "Arrival (2)");
    await expectCards(page, "Arrival", "Ash", "Snow");
    await button(page, "Collapse all").click();
    await expect(page.locator("[data-column] [role=row]")).toHaveCount(0);
    await expectAccessible(page);
    await drag(page, grip(column(page, "Arrival")), column(page, "Storm"), 0.1);
    await order("Arrival (2)", "Storm (1)", "Home (0)");
    await heading(page, "Arrival").getByRole("button").focus();
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await order("Storm (1)", "Arrival (2)", "Home (0)");
    await expect(heading(page, "Arrival").getByRole("button")).toBeFocused();
    await expect(page.getByText("Arrival moved: chapter 2 of 3.")).toBeAttached();
    await button(page, "Expand all").click();
    await expectCards(page, "Arrival", "Ash", "Snow");
  });

  test("a chapter is split at a scene, and one Undo joins it again", async ({ page }) => {
    await grip(card(page, "Ash")).dispatchEvent("contextmenu", { clientX: 200, clientY: 300 });
    const item = page.getByRole("menuitem", { name: "Split here" });
    await expect(page.getByRole("menuitem", { name: "Open" })).toBeVisible();
    // Nothing would be left of the chapter.
    await expect(item).toHaveCount(0);
    await page.keyboard.press("Escape");
    await card(page, "Fog").click({ button: "right", position: { x: 4, y: 26 } });
    await expect(page.getByRole("menuitem", { name: "Open" })).toBeVisible();
    await expect(item).toHaveCount(0);
    await page.keyboard.press("Escape");

    // The new chapter shows also when only the old one is chosen. The last scene can be split off.
    const bar = page.getByRole("region", { name: "Chapters", exact: true });
    await bar.getByRole("button", { name: "Arrival", exact: true }).click();
    await card(page, "Snow").click({ button: "right", position: { x: 4, y: 26 } });
    await item.click();
    await expectCards(page, "Arrival", "Ash");
    await expectCards(page, "New chapter", "Snow");
    await expect(card(page, "Snow")).toBeFocused();
    await expect(page.getByText("New chapter made: chapter 2 of 4.")).toBeAttached();
    await bar.getByRole("button", { name: "All", exact: true }).click();
    await expect(page.locator("[data-column] h2")).toHaveText([
      "Arrival (1)",
      "New chapter (1)",
      "Storm (1)",
      "Home (0)",
    ]);
    await button(page, "Undo").click();
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expect(column(page, "New chapter")).toHaveCount(0);
  });

  test("a chapter that is alone has more room and can't be folded", async ({ page }) => {
    await page
      .getByRole("region", { name: "Chapters", exact: true })
      .getByRole("button", { name: "Storm", exact: true })
      .click();
    await expect(column(page, "Arrival")).toHaveCount(0);
    await expectCards(page, "Storm", "Rose");
    await expectCards(page, "Unplaced", "Fog", "Mist");
    expect((await column(page, "Storm").boundingBox())?.width).toBe(640);
    await expect(heading(page, "Storm").getByRole("button")).toHaveCount(0);
    await expect(button(page, "Collapse all")).toHaveCount(0);
  });
});

test("the board scrolls to a chapter, and the unplaced scenes stay in sight", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page, example("Night", "Dawn", "Noon"));
  await expect(column(page, "Noon")).not.toBeInViewport();
  await expect(column(page, "Unplaced")).toBeInViewport({ ratio: 0.9 });
  // On the tab, the arrow keys go to the next one.
  await page.getByRole("heading", { name: "Plotty" }).click();
  await page.keyboard.press("ArrowRight");
  const board = page.locator("[data-only]");
  expect(await board.evaluate((element) => element.scrollLeft)).toBe(60);
  await button(page, "Collapse all").click();
  await button(page, "Expand all").click();
  await heading(page, "Dawn").getByRole("button").click();
  await page.getByRole("combobox", { name: "Jump to..." }).selectOption("Dawn");
  await expect(column(page, "Dawn")).toBeInViewport({ ratio: 0.9 });
  await expectCards(page, "Dawn");
  await button(page, "1. Arrival: go to this chapter").click();
  await expect(card(page, "Ash")).toBeInViewport();
  await expect(column(page, "Unplaced")).toBeInViewport({ ratio: 0.9 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("everything can be reached, and the page doesn't scroll sideways", async ({ page }) => {
    await open(page);
    await expect(heading(page, "Unplaced")).toHaveText("Unplaced (2)");
    await expect(card(page, "Fog")).toHaveCount(0);
    await expect(card(page, "Ash")).toBeInViewport({ ratio: 0.9 });
    const isWide = () =>
      page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(await isWide()).toBe(false);
    await expectAccessible(page);
    await button(page, "Add a scene before Ash").tap();
    await expect(title(page, "New Card")).toBeFocused();
    await heading(page, "Unplaced").getByRole("button").tap();
    await expectCards(page, "Unplaced", "Fog", "Mist");
    expect(await isWide()).toBe(false);
  });
});
