import { openTag } from "./tagType.ts";
import { chapterChooser, chooseChapters } from "./chapterBar.ts";
import { openChapterMenu } from "./chapterMenu.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu } from "./open.ts";
import { pick, picker } from "./picker.ts";
import { example, openScenes } from "./scenes.ts";

const button = (within: Page | Locator, name: string) =>
  within.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const labels = (within: Page | Locator) => within.getByRole("group", { name: "Colour labels" });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
/** A colour in a menu, or the choice of none. */
const swatch = (page: Page, name: string) => page.getByRole("menuitemradio", { name, exact: true });
const own = (place: Locator) =>
  place.evaluate((element: HTMLElement) => element.style.getPropertyValue("--own"));
const colorOf = (name: string) => LABELS.colors.find((each) => each.name === name)?.color;

/** Ash has a note on its précis, and the tag Mara. */
function labelled(): Story {
  const story = example();
  const note: Idea = {
    ...{ id: "in", text: "Too soon?", type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{
      color: null,
      drawing: "",
      tags: [],
      became: [],
      belongsTo: [],
      passages: [{ id: "in", scene: "sash", words: "grey" }],
    },
  };
  return {
    ...story,
    ideas: [note],
    tags: [
      {
        ...{ id: "tmara", type: "character", name: "Mara", color: null, icon: "" },
        ...{ description: "", otherNames: [], notes: "" },
      },
    ],
    scenes: story.scenes.map((scene) =>
      scene.id === "sash"
        ? {
            ...scene,
            precis: '<p>A <mark data-n="in">grey</mark> morning</p>',
            tags: [{ tag: "tmara", intensity: 1, role: "" }],
          }
        : scene,
    ),
  };
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 1400, height: 1000 });
});

test("the keyboard gives a scene a colour from its menu, and the colour is named", async ({
  page,
}) => {
  await openScenes(page);
  await row(page, "Ash").press("Shift+F10");
  await item(page, "Change colour: Automatic colour").press("Enter");
  await expect(swatch(page, "Automatic colour")).toBeFocused();
  await expect(swatch(page, "Automatic colour")).toBeChecked();
  await expect(page.getByRole("menuitemradio")).toHaveCount(33);
  await expectAccessible(page);
  // There is no 33rd colour below the last grey, but the choice of none.
  await page.keyboard.press("ArrowDown");
  await expect(swatch(page, "Pale red")).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await expect(swatch(page, "Grey")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(swatch(page, "Automatic colour")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect(swatch(page, "Teal")).toBeFocused();
  // Escape goes back without a change.
  await page.keyboard.press("Escape");
  await expect(item(page, "Change colour: Automatic colour")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("Teal");
  await page.keyboard.press("Enter");
  await expect(row(page, "Ash")).toBeFocused();
  expect(await own(row(page, "Ash"))).toBe(colorOf("Teal"));

  await page.keyboard.press("Shift+F10");
  await item(page, "Change colour: Teal").press("Enter");
  await expect(swatch(page, "Teal")).toBeChecked();
  await expect(swatch(page, "Teal")).toHaveText("✓");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  expect(await own(row(page, "Ash"))).toBe("");
});

test("the menu of several scenes or chapters colours all of them, in one step", async ({
  page,
}) => {
  await openScenes(page);
  await row(page, "Ash").click({ position: { x: 100, y: 4 } });
  await row(page, "Rose").click({ position: { x: 3, y: 3 }, modifiers: ["ControlOrMeta"] });
  await row(page, "Rose").click({ position: { x: 3, y: 3 }, button: "right" });
  await item(page, "Change colour of 2 scenes: Automatic colour").click();
  await swatch(page, "Deep blue").click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(row(page, "Rose")).toBeFocused();
  expect(await own(row(page, "Ash"))).toBe(colorOf("Deep blue"));
  expect(await own(row(page, "Rose"))).toBe(colorOf("Deep blue"));
  await page.clock.runFor(1000);
  // Another scene has the menu for itself alone.
  await row(page, "Snow").click({ position: { x: 3, y: 3 }, button: "right" });
  await item(page, "Change colour: Automatic colour").click();
  await swatch(page, "Lime").click();
  expect(await own(row(page, "Ash"))).toBe(colorOf("Deep blue"));
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Undo");
  for (const name of ["Ash", "Rose", "Snow"]) expect(await own(row(page, name))).toBe("");

  await openChapterMenu(page, "Home");
  await item(page, "Change colour: No colour").click();
  await swatch(page, "Red").click();
  await expect(button(page, "Menu of Home")).toBeFocused();
  await chooseChapters(page, "Home", "Storm");
  await openChapterMenu(page, "Storm");
  await item(page, "Change colour of 2 chapters: several colours").click();
  await swatch(page, "Deep blue").click();
  await chapterChooser(page).click();
  const chapter = (id: string) => own(page.locator(`[data-chapter="${id}"]`));
  expect(await chapter("chome")).toBe(colorOf("Deep blue"));
  expect(await chapter("cstorm")).toBe(colorOf("Deep blue"));
  expect(await chapter("carrival")).toBe("");
});

test("the picker names the colour, and the keys go through it", async ({ page }) => {
  await openScenes(page);
  await row(page, "Ash").click({ position: { x: 100, y: 4 } });
  const dot = button(page, "Colour of the scene clicked last");
  const open = picker(page, "Colour of Ash");
  await dot.press("Enter");
  await expect(button(open, "Automatic colour")).toBeFocused();
  await expect(open.getByRole("status")).toHaveText(["Colour of Ash", "Automatic colour"]);
  await expect(labels(page).getByRole("button")).toHaveCount(32);
  await page.keyboard.press("Tab");
  await expect(button(open, "Pale red")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(open).toHaveCount(0);
  await expect(dot).toBeFocused();
  await expect(dot).toHaveAccessibleDescription("Colour of the scene clicked last. Coloured Teal");
  await dot.press("Enter");
  await expect(button(open, "Teal")).toBeFocused();
  await expect(button(open, "Teal")).toHaveAttribute("aria-pressed", "true");
  await expect(button(open, "Teal")).toHaveText("✓");
  await expect(open.getByRole("status").last()).toHaveText("Colour: Teal");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await expect(button(open, "Grey")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dot).toBeFocused();
  expect(await own(row(page, "Ash"))).toBe(colorOf("Teal"));
});

test("a note and its idea have the same colour, from the note and from the card", async ({
  page,
}) => {
  await openScenes(page, labelled());
  await row(page, "Ash").press("Enter");
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  const notes = editor.getByRole("region", { name: "Notes" });
  await editor.getByRole("button", { name: "Notes (1)" }).click();
  const color = button(notes, "Colour of the note on “grey”");
  await color.focus();
  await page.keyboard.press("Enter");
  await pick(page, "Colour of Too soon?", "Lime");
  expect(await own(notes.getByRole("listitem"))).toBe(colorOf("Lime"));
  await expectAccessible(page);
  await expect(color).toBeFocused();
  await button(page, "Close Scene Inspector").click();

  await view(page, "Ideas").click();
  const card = page.locator(".react-flow__node");
  expect(await own(card.locator("[data-paint]"))).toBe(colorOf("Lime"));
  await card.click({ button: "right" });
  await item(page, "Change colour: Lime").click();
  await swatch(page, "Pale violet").click();
  expect(await own(card.locator("[data-paint]"))).toBe(colorOf("Pale violet"));
  await expect(card).toBeFocused();
});

test("a tag takes the same labels, and keeps its own colour until then", async ({ page }) => {
  await openScenes(page, labelled());
  await view(page, "Tags").click();
  await openTag(page, "Mara");
  const details = page.getByRole("region", { name: "Tag Inspector" });
  const open = picker(page, "Colour of Mara");
  await button(details, "Colour: Blue, as its type").press("Enter");
  await expect(button(open, "Colour of its type")).toBeFocused();
  await expect(button(open, "Colour of its type")).toHaveAttribute("aria-pressed", "true");
  await expect(labels(open).getByRole("button")).toHaveCount(32);
  await expectAccessible(page);
  await pick(page, "Colour of Mara", "Teal");
  await expect(button(details, "Colour: Teal")).toBeVisible();
  await expectAccessible(page);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(button(details, "Colour: Blue, as its type")).toBeVisible();
  await chooseInMenu(page, "Redo");
  await expect(button(details, "Colour: Teal")).toBeVisible();
  await button(details, "Colour: Teal").click();
  await pick(page, "Colour of Mara", "Colour of its type");
  await expect(button(details, "Colour: Blue, as its type")).toBeVisible();
});

test("a colour that isn’t a label stays, and the labels are the same in Neon", async ({ page }) => {
  const story = example();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) => ({ ...scene, color: "#abcdef" })),
  });
  await row(page, "Ash").click({ position: { x: 100, y: 4 } });
  const dot = button(page, "Colour of the scene clicked last");
  const open = picker(page, "Colour of Ash");
  await dot.click();
  await expect(open.getByRole("status").last()).toHaveText("Colour: another one");
  await expect(labels(page).locator('[aria-pressed="true"]')).toHaveCount(0);
  expect(await own(row(page, "Ash"))).toBe("#abcdef");
  await page.keyboard.press("Escape");
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: "Neon" }).check();
  await page.keyboard.press("Escape");
  await dot.click();
  await expect(button(open, "Teal")).toHaveCSS("background-color", "rgb(189, 244, 231)");
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger colours a tag at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openScenes(page, labelled());
    await view(page, "Tags").tap();
    await page.locator("button[data-tag]", { hasText: "Mara" }).tap();
    await button(page, "Open the tag Mara").tap();
    const details = page.getByRole("region", { name: "Tag Inspector" });
    await button(details, "Colour: Blue, as its type").tap();
    await expect(picker(page, "Colour of Mara")).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await button(picker(page, "Colour of Mara"), "Deep purple").tap();
    await expect(button(details, "Colour: Deep purple")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
