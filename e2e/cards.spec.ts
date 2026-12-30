import { expectAutosaved } from "./autosaved.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Scene, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { drag, example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const card = (page: Page, name: string) => page.getByRole("article", { name, exact: true });
const group = (page: Page, name: string) =>
  page.getByRole("region", { name: new RegExp(`${name} \\(`) });
const title = (page: Page, name: string) =>
  page.getByRole("textbox", { name: `Title of ${name}`, exact: true });
const editor = (page: Page) => page.getByRole("region", { name: "Edit scene" });
const isWider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

async function expectCards(page: Page, name: string, ...titles: string[]) {
  await expect(group(page, name).locator("h2")).toContainText(`${name} (${titles.length})`);
  const cards = group(page, name).getByRole("article");
  await expect(cards).toHaveCount(titles.length);
  for (const [i, each] of titles.entries()) await expect(cards.nth(i)).toHaveAccessibleName(each);
}

function withScene(name: string, words: Partial<Scene>, more: Partial<Story> = {}): Story {
  const story = example();
  const scenes = story.scenes.map((scene) =>
    scene.title === name ? { ...scene, ...words } : scene,
  );
  return { ...story, scenes, ...more };
}

async function openCards(page: Page, story?: Story) {
  await openScenes(page, story);
  await button(page, "Detail").click();
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
  });

  test("scenes stand under their chapters, and the unplaced ones beside them", async ({ page }) => {
    await openCards(page);
    await expect(button(page, "Detail")).toBeFocused();
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expectCards(page, "Storm", "Rose");
    await expectCards(page, "Home");
    await expect(group(page, "Home")).toContainText("No placed scenes yet. Drop a scene here.");
    await expectCards(page, "Unplaced", "Fog", "Mist");
    const [left, right] = [
      await group(page, "Arrival").boundingBox(),
      await group(page, "Unplaced").boundingBox(),
    ];
    expect(right?.y).toBe(left?.y);
    await expect(button(page, "Show only unplaced")).toHaveCount(0);
    await expectAccessible(page);

    // With one chapter chosen, only that one shows, and the unplaced scenes stay.
    const bar = page.getByRole("region", { name: "Chapters", exact: true });
    await bar.getByRole("button", { name: "Storm", exact: true }).click();
    await expect(group(page, "Arrival")).toHaveCount(0);
    await expectCards(page, "Storm", "Rose");
    await expectCards(page, "Unplaced", "Fog", "Mist");
  });

  test("what is written on a card is the same everywhere", async ({ page }) => {
    await openCards(page);
    await title(page, "Ash").fill("Ember");
    await button(page, "Edit the précis of Ember").click();
    const precis = page.getByRole("textbox", { name: "Précis of Ember", exact: true });
    await expect(precis).toBeFocused();
    // These letters and keys belong to the text.
    await page.keyboard.type("It is just dusk. u");
    await page.keyboard.press("Backspace");
    await expectCards(page, "Arrival", "Ember", "Snow");
    await expect(card(page, "Ember").getByText("0 words")).toBeVisible();

    const ember = card(page, "Ember");
    await ember.getByRole("button", { name: "Jotter", exact: true }).click();
    await page.getByRole("textbox", { name: "Jotter of Ember", exact: true }).click();
    await page.keyboard.type("Look at https://example.org/ash. ");
    await expect(ember.getByRole("link", { name: "example.org/ash" })).toHaveAttribute(
      "href",
      "https://example.org/ash",
    );
    await ember.getByRole("button", { name: "Jotter, has notes", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Jotter of Ember" })).toHaveCount(0);

    await ember.getByRole("combobox", { name: "+ tag" }).fill("Fire");
    await page.keyboard.press("Enter");
    await ember.getByRole("combobox", { name: "Role in this scene" }).fill("Warns them");
    await page.keyboard.press("Tab");
    await expectAccessible(page);

    // Only one précis is open for writing. The other stays to be read.
    await card(page, "Snow").getByText("What happens in this scene?").click();
    await expect(page.getByRole("textbox", { name: "Précis of Snow" })).toBeFocused();
    await expect(precis).toHaveCount(0);
    await expect(ember.getByText("It is just dusk.")).toBeVisible();

    await button(page, "Open Ember").click();
    await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Ember");
    await expect(editor(page).getByRole("textbox", { name: "Précis" })).toHaveText(
      "It is just dusk.",
    );
    await expect(editor(page).getByRole("listitem", { name: "Fire" })).toBeVisible();
    await button(page, "Close Edit scene").click();
    await button(page, "Overview").click();
    await expect(page.getByRole("row", { name: "Ember", exact: true })).toBeVisible();
  });

  test("a card moves with its buttons, by its chapter and by dragging", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 1700 });
    await openCards(page);
    const up = button(page, "Move Snow up");
    await expect(button(page, "Move Snow down")).toHaveAttribute("aria-disabled", "true");
    await up.press("Enter");
    await expectCards(page, "Arrival", "Snow", "Ash");
    await expect(up).toBeFocused();
    await expect(up).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByText("Snow moved: 1 of 2 in Arrival.")).toBeAttached();
    await button(page, "Move Mist up").click();
    await expectCards(page, "Unplaced", "Mist", "Fog");

    await page.getByRole("combobox", { name: "Chapter of Mist" }).selectOption("2. Storm");
    await expectCards(page, "Storm", "Rose", "Mist");
    await expect(card(page, "Mist")).toBeFocused();
    await expectCards(page, "Unplaced", "Fog");

    const grip = (name: string) => card(page, name).getByTitle("Drag to move");
    await drag(page, grip("Fog"), card(page, "Snow"), 0.5, 0.75);
    await expectCards(page, "Arrival", "Snow", "Fog", "Ash");
    await expect(group(page, "Unplaced")).toContainText("No unplaced scenes.");
    await drag(page, grip("Snow"), group(page, "Unplaced"), 0.5, 0.5);
    await expectCards(page, "Unplaced", "Snow");

    // A folded chapter takes it at the end, and stays folded.
    const storm = group(page, "Storm").locator("h2").getByRole("button");
    await storm.click();
    await drag(page, grip("Fog"), storm);
    await expect(storm).toHaveAttribute("aria-expanded", "false");
    await expect(storm).toContainText("Storm (3)");
    await storm.click();
    await expectCards(page, "Storm", "Rose", "Mist", "Fog");
  });

  test("a card is added in its place, and one is deleted with a second click", async ({ page }) => {
    await page.clock.install();
    await openCards(page);
    await button(page, "Add a scene before Snow").click();
    await expect(title(page, "New Card")).toBeFocused();
    await page.keyboard.type("Ember");
    await expectCards(page, "Arrival", "Ash", "Ember", "Snow");
    await button(page, "+ New Card").click();
    await page.keyboard.type("Hail");
    await expectCards(page, "Unplaced", "Fog", "Mist", "Hail");
    await expect(card(page, "Hail")).toBeInViewport({ ratio: 0.9 });

    // Changes that follow each other at once would be one step of Undo.
    await page.clock.runFor(1000);
    await button(page, "Delete Ember").click();
    await expectCards(page, "Arrival", "Ash", "Ember", "Snow");
    await button(page, "Delete scene?").click();
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expect(card(page, "Snow")).toBeFocused();
    // On a card itself these keys do nothing, as there is no selection.
    for (const key of ["Delete", "u", "ControlOrMeta+ArrowLeft"]) await page.keyboard.press(key);
    await expectCards(page, "Arrival", "Ash", "Snow");
    await page.getByText("Deleted “Ember”.").getByRole("button", { name: "Undo" }).click();
    await expectCards(page, "Arrival", "Ash", "Ember", "Snow");
  });

  test("notes on passages are listed, and writing keeps them", async ({ page }) => {
    const idea = {
      id: "i1",
      text: "See https://example.org/snow",
      type: "event",
      x: 0,
      y: 0,
      where: "board",
      reason: "",
      tags: [],
      became: [],
      color: null,
      drawing: "",
      about: { scene: "sash", passage: "It snows" },
    } as const;
    const precis = '<p><mark data-n="i1">It snows</mark> on the mill.</p>';
    await openCards(page, withScene("Ash", { precis }, { ideas: [idea] }));
    const ash = card(page, "Ash");
    await ash.getByText("It snows on the mill.").click();
    await expect(page.getByRole("textbox", { name: "Précis of Ash" })).toBeFocused();
    await page.keyboard.type(" Still.");
    // A new one is written on the card.
    for (const _ of "Still.") await page.keyboard.press("Shift+ArrowLeft");
    await ash.getByRole("button", { name: "+ Add note" }).click();
    await expect(button(page, "Notes on passages (2)")).toHaveAttribute("aria-expanded", "true");
    const added = ash.getByRole("textbox", { name: /^Note on “.*Still/ });
    await expect(added).toBeFocused();
    await page.keyboard.type("Until spring?");
    await page.keyboard.press("Tab");
    await expect(ash.getByRole("link", { name: "example.org/snow" })).toBeVisible();
    await expectAccessible(page);
    await ash.getByRole("button", { name: "“It snows”" }).click();
    await expect(editor(page).getByRole("textbox", { name: "Précis" })).toHaveText(
      "It snows on the mill. Still.",
    );
  });

  test("Detail opens at the scene that was last clicked, also in a folded chapter", async ({
    page,
  }) => {
    await openCards(page, example("Night", "Dawn", "Noon"));
    const heading = (name: string) => group(page, name).locator("h2").getByRole("button");
    await heading("Storm").click();
    await heading("Arrival").click();
    await button(page, "Overview").click();
    await page.getByRole("row", { name: "Rose", exact: true }).click();
    await button(page, "Detail").click();
    await expect(card(page, "Rose")).toBeInViewport({ ratio: 0.9 });
    await expect(heading("Arrival")).toHaveAttribute("aria-expanded", "false");

    // Leave time for the browser to keep the story as well as the folding.
    await expectAutosaved(page);
    await page.reload();
    await page.getByRole("tab", { name: "Scenes" }).click();
    await button(page, "Detail").click();
    await expect(heading("Arrival")).toHaveAttribute("aria-expanded", "false");
    await expect(heading("Storm")).toHaveAttribute("aria-expanded", "true");
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the unplaced scenes come last, or alone", async ({ page }) => {
    await openCards(page);
    await expectCards(page, "Arrival", "Ash", "Snow");
    await expectCards(page, "Unplaced", "Fog", "Mist");
    expect(await isWider(page)).toBe(false);
    await expectAccessible(page);
    await button(page, "Show only unplaced").tap();
    await expect(group(page, "Arrival")).toHaveCount(0);
    await expect(card(page, "Fog")).toBeInViewport();
    await button(page, "Edit the précis of Fog").tap();
    await page.getByRole("textbox", { name: "Précis of Fog" }).fill("It is grey.");
    expect(await isWider(page)).toBe(false);
    await button(page, "Move Mist up").tap();
    await expectCards(page, "Unplaced", "Mist", "Fog");
    await button(page, "Show only unplaced").tap();
    await group(page, "Arrival").locator("h2").getByRole("button").tap();
    await expect(card(page, "Ash")).toHaveCount(0);
  });
});

test("the columns scroll, and the page is no taller than the window", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openScenes(page, example());
  await page.getByRole("button", { name: "Detail", exact: true }).click();
  await expect(page.getByRole("article", { name: "Mist" })).toBeAttached();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
    .toBeLessThan(10);
});
