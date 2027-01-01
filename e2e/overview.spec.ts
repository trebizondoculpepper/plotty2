import { chooseChapters } from "./chapterBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { drag, example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";
import { openChapterMenu } from "./chapterMenu.ts";
import { choose } from "./skins.ts";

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

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await openScenes(page);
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
    await card(page, "Rose").click({ position: { x: 4, y: 4 } });
    await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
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

  test("a chapter is moved by its heading or with the keys, also when it is folded", async ({
    page,
  }) => {
    const order = async (...names: string[]) => {
      await expect(page.locator("[data-column] h2")).toHaveText(names);
    };
    const arrival = heading(page, "Arrival").getByRole("button");
    await card(page, "Snow").click({ position: { x: 4, y: 26 } });
    // Given up, nothing has changed.
    const [from, to] = [await arrival.boundingBox(), await column(page, "Home").boundingBox()];
    if (!from || !to) throw new Error("Not on the page");
    await page.mouse.move(from.x + 40, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width * 0.8, from.y + 10, { steps: 5 });
    await expect(column(page, "Home").locator("..")).toHaveAttribute("data-side", "after");
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await order("Arrival (2)", "Storm (1)", "Home (0)");
    await drag(page, arrival, column(page, "Home"), 0.8);
    await order("Storm (1)", "Home (0)", "Arrival (2)");
    // A drag is no click, which would fold it.
    await expect(arrival).toHaveAttribute("aria-expanded", "true");
    await expect(card(page, "Snow")).toHaveAttribute("aria-selected", "true");
    await chooseInMenu(page, "Undo");
    await order("Arrival (2)", "Storm (1)", "Home (0)");
    await drag(page, grip(column(page, "Arrival")), column(page, "Home"), 0.8);
    await expectCards(page, "Arrival", "Ash", "Snow");
    await button(page, "Collapse all").click();
    await expect(page.locator("[data-column] [role=row]")).toHaveCount(0);
    await expectAccessible(page);
    // The menu is in reach without a right-click here too, and leaves the chapter folded.
    await button(page, "Menu of Arrival").click();
    await expect(page.getByRole("menuitem", { name: "Move later" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(button(page, "Menu of Arrival")).toBeFocused();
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
    await expect(page.getByRole("menuitem", { name: "Scene Inspector" })).toBeVisible();
    // Nothing would be left of the chapter.
    await expect(item).toHaveCount(0);
    await page.keyboard.press("Escape");
    await card(page, "Fog").click({ button: "right", position: { x: 4, y: 26 } });
    await expect(page.getByRole("menuitem", { name: "Scene Inspector" })).toBeVisible();
    await expect(item).toHaveCount(0);
    await page.keyboard.press("Escape");

    // The new chapter shows also when only the old one is chosen. The last scene can be split off.
    await chooseChapters(page, "Arrival");
    await card(page, "Snow").click({ button: "right", position: { x: 4, y: 26 } });
    await item.click();
    await expectCards(page, "Arrival", "Ash");
    await expectCards(page, "New chapter", "Snow");
    await expect(card(page, "Snow")).toBeFocused();
    await expect(page.getByText("New chapter made: chapter 2 of 4.")).toBeAttached();
    await chooseChapters(page);
    await expect(page.locator("[data-column] h2")).toHaveText([
      "Arrival (1)",
      "New chapter (1)",
      "Storm (1)",
      "Home (0)",
    ]);
    await chooseInMenu(page, "Undo");
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expect(column(page, "New chapter")).toHaveCount(0);
  });

  test("a double click, Return and the menu open the same scene, placed or not", async ({
    page,
  }) => {
    const editor = page.getByRole("region", { name: "Scene Inspector" });
    const title = editor.getByRole("textbox", { name: "Title" });
    for (const [name, open] of [
      ["Rose", (scene) => scene.press("Enter")],
      ["Snow", (scene) => grip(scene).dblclick()],
      ["Fog", (scene) => scene.getByRole("textbox").dblclick()],
      [
        "Mist",
        async (scene) => {
          await scene.click({ button: "right" });
          await page.getByRole("menuitem", { name: "Scene Inspector", exact: true }).click();
        },
      ],
    ] satisfies [string, (scene: Locator) => Promise<void>][]) {
      // One scene after the other.
      /* oxlint-disable no-await-in-loop */
      await open(card(page, name));
      await expect(title).toHaveValue(name);
      await expect(title).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(editor).toHaveCount(0);
      await expect(card(page, name)).toBeFocused();
      /* oxlint-enable no-await-in-loop */
    }
    // Whoever writes in a title already selects a word.
    const field = card(page, "Ash").getByRole("textbox");
    await field.click();
    await field.dblclick();
    await expect(field).toBeFocused();
    await expect(editor).toHaveCount(0);
    await field.click({ button: "right" });
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("a click with Cmd or Shift on a title selects, and doesn’t write in it", async ({
    page,
  }) => {
    const selected = page.getByRole("row", { selected: true });
    const names = async (...expected: string[]) => {
      await expect(selected).toHaveCount(expected.length);
      for (const [i, name] of expected.entries()) {
        // oxlint-disable-next-line no-await-in-loop -- in the order of the page
        await expect(selected.nth(i)).toHaveAccessibleName(name);
      }
    };
    await title(page, "Ash").click();
    await expect(title(page, "Ash")).toBeFocused();
    await names("Ash");
    await title(page, "Rose").click({ modifiers: ["ControlOrMeta"] });
    await names("Ash", "Rose");
    await expect(card(page, "Rose")).toBeFocused();
    await title(page, "Rose").click({ modifiers: ["ControlOrMeta"] });
    await names("Ash");
    await title(page, "Ash").click();
    await title(page, "Rose").click({ modifiers: ["Shift"] });
    await names("Ash", "Snow", "Rose");
    await expect(card(page, "Rose")).toBeFocused();
    // While writing, Shift marks letters and nothing else.
    await title(page, "Snow").click();
    await title(page, "Snow").click({ modifiers: ["Shift"], position: { x: 5, y: 8 } });
    await expect(title(page, "Snow")).toBeFocused();
    await names("Snow");
  });

  test("a chapter that is alone has more room and can't be folded", async ({ page }) => {
    await chooseChapters(page, "Storm");
    await expect(column(page, "Arrival")).toHaveCount(0);
    await expectCards(page, "Storm", "Rose");
    await expectCards(page, "Unplaced", "Fog", "Mist");
    expect((await column(page, "Storm").boundingBox())?.width).toBe(640);
    await expect(heading(page, "Storm").getByRole("button")).toHaveCount(0);
    await expect(button(page, "Collapse all")).toHaveCount(0);
  });
});

test("the board scrolls to any column, and all end at the bottom of the window", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1000 });
  await openScenes(page, example("Night", "Dawn", "Noon"));
  await expect(column(page, "Noon")).not.toBeInViewport();
  // What is outside the book scrolls with the chapters, and is as quick to reach.
  const jump = page.getByRole("combobox", { name: "Jump to..." });
  await expect(column(page, "Unplaced")).not.toBeInViewport();
  await jump.selectOption("Unplaced");
  await expect(column(page, "Unplaced")).toBeInViewport({ ratio: 0.99 });
  await expect(jump).toHaveValue("");
  // Columns end at the bottom of the window, however many lines the rows above them take.
  await page.addStyleTag({ content: '[aria-label="This view"] { padding-top: 60px !important }' });
  await expect(column(page, "Unplaced")).toBeInViewport({ ratio: 0.99 });
  // On the tab, the arrow keys go to the next one.
  await page.getByRole("heading", { level: 1 }).click();
  const board = page.locator("[data-only]");
  await board.evaluate((element) => element.scrollTo(0, 0));
  await page.keyboard.press("ArrowRight");
  expect(await board.evaluate((element) => element.scrollLeft)).toBe(60);
  await button(page, "Collapse all").click();
  await button(page, "Expand all").click();
  await heading(page, "Dawn").getByRole("button").click();
  await page.getByRole("combobox", { name: "Jump to..." }).selectOption("Dawn");
  await expect(column(page, "Dawn")).toBeInViewport({ ratio: 0.9 });
  await expectCards(page, "Dawn");
  await button(page, "1. Arrival: go to this chapter").click();
  await expect(card(page, "Ash")).toBeInViewport();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("everything can be reached, and the page doesn't scroll sideways", async ({ page }) => {
    await openScenes(page);
    await expect(heading(page, "Unplaced")).toHaveText("Unplaced (2)");
    await expect(card(page, "Ash")).toBeInViewport({ ratio: 0.9 });
    const isWide = () =>
      page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(await isWide()).toBe(false);
    await expectAccessible(page);
    await button(page, "Add a scene before Ash").tap();
    await expect(title(page, "New Card")).toBeFocused();
    await page.getByRole("combobox", { name: "Jump to..." }).selectOption("Unplaced");
    await expect(card(page, "Fog")).toBeInViewport({ ratio: 0.9 });
    await expectCards(page, "Unplaced", "Fog", "Mist");
    expect(await isWide()).toBe(false);
  });
});

/** Where the parts of a column stand, seen from its top, and what its heading looks like. */
const shapeOf = (page: Page, name: string) =>
  column(page, name).evaluate((section) => {
    const heading = section.querySelector("header");
    const button = section.querySelector('header button[aria-label^="Menu of"]');
    const cards = heading?.nextElementSibling;
    if (!heading || !button || !cards) throw new Error("The column lacks a part");
    const from = (part: Element) =>
      Math.round(part.getBoundingClientRect().top - section.getBoundingClientRect().top);
    const look = getComputedStyle(heading);
    return {
      heading: from(heading),
      title: from(heading.querySelector("h2") ?? heading),
      button: from(button),
      cards: from(cards),
      line: `${look.borderBottomWidth} ${look.borderBottomColor}`,
      above: look.borderTopWidth,
      corners: look.borderRadius,
    };
  });

for (const width of [1280, 320]) {
  test(`in Penguin a chapter with a colour stands like the others, ${width} pixels wide`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScenes(page);
    await choose(page, "Penguin");
    const before = await shapeOf(page, "Storm");
    expect(before).toMatchObject({ above: "0px", corners: "0px" });
    const paint = () =>
      column(page, "Storm")
        .locator("header")
        .evaluate((header) => getComputedStyle(header).backgroundColor);
    const orange = await paint();
    for (const color of ["Deep blue", "No colour"]) {
      await openChapterMenu(page, "Storm");
      await page.getByRole("menuitem", { name: /^Change colour: / }).click();
      await page.getByRole("menuitemradio", { name: color, exact: true }).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
      if (color === "No colour") await expect.poll(paint).toBe(orange);
      else await expect.poll(paint).not.toBe(orange);
      for (const name of ["Arrival", "Storm", "Home"])
        expect(await shapeOf(page, name)).toEqual(before);
      await expectAccessible(page);
    }
  });
}
