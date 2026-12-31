import { chooseChapters } from "./chapterBar.ts";
import type { TagTypeId } from "../src/model/tagTypes.ts";
import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story, type Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectTitle, rename } from "./storyTitle.ts";
import { expectReadable, isFaded } from "./fading.ts";
import { chooseInMenu, expectCan, openKept } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const card = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const row = (page: Page) => page.getByRole("region", { name: "Tags", exact: true });
const chip = (page: Page, name: string | RegExp) => row(page).getByRole("button", { name });
const field = (page: Page) => row(page).getByRole("textbox", { name: "Add tag" });
const filtering = (page: Page) => page.getByText(/^Filtering: /);

/** Mara is in Ash and in Fog, which is unplaced. The shoe is in Snow. Nothing is in the bell. */
function example(): Story {
  const blank = newStory("Cinder");
  const tag = (id: string, name: string, type: TagTypeId): Tag => ({
    id,
    name,
    type,
    icon: "",
    description: "",
    color: "#d6e4f7",
    otherNames: [],
    notes: "",
  });
  const scene = (title: string, chapter: string | null, tags: readonly string[]): Scene => ({
    id: `s${title.toLowerCase()}`,
    chapter,
    title,
    prompt: "",
    precis: "",
    text: `<p>${title} falls.</p>`,
    notes: "",
    tags: tags.map((id) => ({ tag: id, intensity: 1, role: "", passage: "" })),
    color: null,
    stamps: [],
    importance: 2,
    target: null,
    angle: null,
  });
  return {
    ...blank,
    chapters: ["Arrival", "Storm"].map((title) => ({
      id: `c${title.toLowerCase()}`,
      color: null,
      title,
      notes: "",
    })),
    tags: [
      tag("tmara", "Mara", "character"),
      tag("tshoe", "Glass shoe", "thing"),
      tag("tbell", "Bell", "thing"),
    ],
    scenes: [
      scene("Ash", "carrival", ["tmara"]),
      scene("Snow", "carrival", ["tshoe"]),
      scene("Rose", "cstorm", []),
      scene("Fog", null, ["tmara"]),
    ],
  };
}

async function open(page: Page) {
  await openKept(page, example());
  await expect(page).toHaveTitle("Plotty: Cinder");
  await tab(page, "Scenes").click();
}

async function expectDimmed(page: Page, ...titles: string[]) {
  const dimmed = page.locator('main [data-dimmed="true"]');
  await expect(dimmed).toHaveCount(titles.length);
  for (const [i, title] of titles.entries()) await expect(dimmed.nth(i)).toContainText(title);
}

test("a chip fades the scenes without its tag, and they can still be used", async ({ page }) => {
  await open(page);
  await rename(page, "Cinder two");
  await expectAccessible(page);
  await expect(button(page, "Clear filters")).toHaveCount(0);
  await chip(page, /^Mara 2/).click();
  await expect(chip(page, /Mara 2/)).toHaveAttribute("aria-pressed", "true");
  await expect(filtering(page)).toHaveText(
    "Filtering: scenes tagged Mara — 2 of 4 shown, others dimmed",
  );
  expect(await isFaded(card(page, "Snow"))).toBe(true);
  expect(await isFaded(card(page, "Rose"))).toBe(true);
  expect(await isFaded(card(page, "Ash"))).toBe(false);
  expect(await isFaded(card(page, "Fog"))).toBe(false);
  await card(page, "Snow").click({ position: { x: 4, y: 26 } });
  await expect(card(page, "Snow")).toHaveAttribute("aria-selected", "true");
  expect(await isFaded(card(page, "Snow"))).toBe(false);

  // Another chip takes its place, and only the scenes that show are counted.
  await chip(page, /^Glass shoe 1/).click();
  await expect(chip(page, /^Mara 2/)).toHaveAttribute("aria-pressed", "false");
  await chooseChapters(page, "Arrival");
  await expect(filtering(page)).toContainText("Glass shoe — 1 of 3 shown");
  await chip(page, /Glass shoe 1/).click();
  await expect(filtering(page)).toHaveCount(0);
  await expect(page.locator('[data-dimmed="true"]')).toHaveCount(0);
  // Nothing of this is a change to the story, and what could be undone before still can.
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Cinder");
  await expectCan(page, "Undo", false);
});

test("the filter works in every view, until it is cleared", async ({ page }) => {
  await open(page);
  await chip(page, /^Mara 2/).click();
  const news = page.getByText("Tag filter: scenes tagged Mara (2 of 4); others dimmed");
  await expect(news).toHaveCount(0);

  await tab(page, "Wheel").click();
  await expect(news).toBeVisible();
  await expectDimmed(page, "Snow", "Rose");
  await page.mouse.move(0, 0);
  await expectReadable(page, 2);
  await tab(page, "Text").click();
  await expectDimmed(page, "Snow falls.", "Rose falls.");
  await tab(page, "Threads").click();
  await expectDimmed(page, "Snow");
  await tab(page, "Intensity").click();
  await expect(news).toBeVisible();
  // The numbers of the two scenes on the axis.
  await expectDimmed(page, "Snow", "Rose");

  await button(page, "Clear filter").click();
  await expect(news).toHaveCount(0);
  await expectDimmed(page);
  await tab(page, "Scenes").click();
  await chip(page, /^Mara 2/).click();
  await tab(page, "Wheel").click();
  await button(page, "Clear filters").click();
  await expectDimmed(page);
  await expect(button(page, "Clear filters")).toHaveCount(0);
  await expect(page.getByText("Nothing is filtered now.")).toHaveCount(1);
  await expect(tab(page, "Wheel")).toBeFocused();
  await tab(page, "Scenes").click();
  await expect(chip(page, /^Mara 2/)).toHaveAttribute("aria-pressed", "false");
});

test("Clear filters also lets go of a tag that is picked out", async ({ page }) => {
  await open(page);
  await tab(page, "Threads").click();
  const mara = page
    .getByRole("region", { name: "Tags to show" })
    .getByRole("button", { name: "Mara", exact: true });
  await mara.click();
  await expect(mara).toHaveAttribute("aria-pressed", "true");
  await button(page, "Clear filters").click();
  await expect(mara).toHaveAttribute("aria-pressed", "false");
  await mara.click();
  await tab(page, "Intensity").click();
  await expect(button(page, "Clear filters")).toHaveCount(0);
});

test("tags are added and deleted here, and the menu shows those of one type", async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.clock.runFor(1000);
  await row(page).getByRole("combobox").selectOption("Thing");
  await expect(row(page).getByRole("listitem")).toHaveText([/Glass shoe 1/, /Bell 0/]);
  await field(page).fill("Lamp");
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveValue("");
  await expect(row(page).getByRole("listitem")).toHaveCount(3);
  await page.clock.runFor(1000);
  await field(page).fill("mara");
  await page.keyboard.press("Enter");
  await expect(row(page)).toContainText("There is already a tag “Mara”.");

  // An unused tag goes at once, and one that is used asks first.
  await button(page, "Delete Bell").click();
  await expect(field(page)).toBeFocused();
  await expect(chip(page, /^Bell/)).toHaveCount(0);
  await page.clock.runFor(1000);
  await chip(page, /^Glass shoe/).click();
  await button(page, "Delete Glass shoe from 1 scene").click();
  await expect(row(page).getByRole("listitem")).toHaveCount(2);
  await button(page, "delete?").click();
  await expect(chip(page, /Glass shoe/)).toHaveCount(0);
  // Its filter ends with it.
  await expect(filtering(page)).toHaveCount(0);
  await expect(page.locator('[data-dimmed="true"]')).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(chip(page, /Glass shoe 1/)).toBeVisible();
});

test("the library opens over the view, and closes again", async ({ page }) => {
  await open(page);
  await button(page, "Library…").click();
  const library = page.getByRole("dialog", { name: "Tag library" });
  await expect(library).toBeVisible();
  await library.getByRole("button", { name: /Mara/ }).click();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(library).toHaveCount(0);
  await expect(button(page, "Library…")).toBeFocused();

  // A tag that is opened from it stands beside the view, with the library out of the way.
  await page.keyboard.press("Enter");
  await library.getByRole("button", { name: /Mara/ }).press("Shift+F10");
  await page.getByRole("menuitem", { name: "Tag Inspector" }).press("Enter");
  const tag = page.getByRole("region", { name: "Tag Inspector" });
  await expect(tag).toBeFocused();
  await expect(library).toHaveCount(0);
  const name = tag.getByRole("textbox", { name: "Name", exact: true });
  await name.fill("Marta");
  await button(page, "Close Tag Inspector").click();
  await expect(button(page, "Library…")).toBeFocused();
  await expect(chip(page, /^Marta 2/)).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a filter is chosen and cleared by touch", async ({ page }) => {
    await open(page);
    await expectAccessible(page);
    await chip(page, /^Mara 2/).tap();
    expect(await isFaded(card(page, "Snow"))).toBe(true);
    const isWide = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(isWide).toBe(false);
    await button(page, "Clear filter").tap();
    await expect(filtering(page)).toHaveCount(0);
    await button(page, "Library…").tap();
    await expectAccessible(page);
  });
});
