import { chapterChooser } from "./chapterBar.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const button = (within: Page | Locator, name: string) =>
  within.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const sheet = (page: Page) => page.getByRole("region", { name: "Colours", exact: true });
const labels = (within: Page | Locator) => within.getByRole("group", { name: "Colour labels" });
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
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
      about: { scene: "sash", passage: "grey" },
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
  await item(page, "Colour…").press("Enter");
  await expect(button(sheet(page), "Automatic colour")).toBeFocused();
  await expect(sheet(page).getByRole("status")).toHaveText([
    "Recolouring: Ash",
    "Automatic colour",
  ]);
  await expect(labels(page).getByRole("button")).toHaveCount(32);
  await page.keyboard.press("Tab");
  await expect(button(sheet(page), "Pale red")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect(button(sheet(page), "Teal")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(sheet(page).getByRole("status").last()).toHaveText("Colour: Teal");
  await expect(button(sheet(page), "Teal")).toHaveAttribute("aria-pressed", "true");
  await expect(button(sheet(page), "Teal")).toHaveText("✓");
  expect(await own(row(page, "Ash"))).toBe(colorOf("Teal"));
  await expectAccessible(page);
  // There is no 33rd colour below the last grey.
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  await expect(button(sheet(page), "Grey")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(row(page, "Ash")).toBeFocused();

  await row(page, "Ash").press("Shift+F10");
  await item(page, "Colour…").press("Enter");
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(sheet(page).getByRole("status").last()).toHaveText("Automatic colour");
});

test("the menu of several scenes colours all of them", async ({ page }) => {
  await openScenes(page);
  await row(page, "Ash").click({ position: { x: 100, y: 4 } });
  await row(page, "Rose").click({ position: { x: 3, y: 3 }, modifiers: ["ControlOrMeta"] });
  await row(page, "Rose").click({ position: { x: 3, y: 3 }, button: "right" });
  await item(page, "Colour 2 scenes…").click();
  await expect(sheet(page)).toContainText("Recolouring: 2 scenes");
  await button(sheet(page), "Deep blue").click();
  expect(await own(row(page, "Ash"))).toBe(colorOf("Deep blue"));
  expect(await own(row(page, "Rose"))).toBe(colorOf("Deep blue"));
  await button(page, "Colour of Home").click();
  await button(sheet(page), "Deep blue").click();
  await chapterChooser(page).click();
  expect(await own(page.locator('[data-chapter="chome"]'))).toBe(colorOf("Deep blue"));
});

test("a note and its idea have the same colour, from the note and from the card", async ({
  page,
}) => {
  await openScenes(page, labelled());
  await row(page, "Ash").press("Enter");
  const editor = page.getByRole("region", { name: "Edit scene" });
  const notes = editor.getByRole("region", { name: "Notes" });
  await editor.getByRole("button", { name: "Notes (1)" }).click();
  const color = button(notes, "Colour of the note on “grey”");
  await color.focus();
  await page.keyboard.press("Enter");
  await expect(sheet(page).getByRole("tab", { name: "Idea" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(sheet(page)).toContainText("Recolouring: 1 idea");
  await button(sheet(page), "Lime").click();
  expect(await own(notes.getByRole("listitem"))).toBe(colorOf("Lime"));
  await expectAccessible(page);
  await button(page, "Close Colours").click();
  await expect(color).toBeFocused();
  await button(page, "Close Edit scene").click();

  await view(page, "Ideas").click();
  const card = page.locator(".react-flow__node");
  expect(await own(card.locator("[data-paint]"))).toBe(colorOf("Lime"));
  await card.click({ button: "right" });
  await item(page, "Colour…").click();
  await button(sheet(page), "Pale violet").click();
  expect(await own(card.locator("[data-paint]"))).toBe(colorOf("Pale violet"));
  await page.keyboard.press("Escape");
  await expect(card).toBeFocused();
});

test("a tag takes the same labels, and keeps its own colour until then", async ({ page }) => {
  await openScenes(page, labelled());
  await view(page, "Tags").click();
  await page.locator("button[data-tag]", { hasText: "Mara" }).click();
  const details = page.getByRole("region", { name: "The tag Mara" });
  await button(details, "Colour: Blue, as its type").focus();
  await page.keyboard.press("Enter");
  await expect(button(details, "Colour: Blue, as its type")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(button(details, "Colour of its type")).toHaveAttribute("aria-pressed", "true");
  await expect(labels(details).getByRole("button")).toHaveCount(32);
  await button(details, "Teal").click();
  await expect(button(details, "Colour: Teal")).toBeVisible();
  await expectAccessible(page);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(button(details, "Colour: Blue, as its type")).toBeVisible();
  await chooseInMenu(page, "Redo");
  await expect(button(details, "Colour: Teal")).toBeVisible();
  await button(details, "Colour of its type").click();
  await expect(button(details, "Colour: Blue, as its type")).toBeVisible();
});

test("a colour that isn’t a label stays, and the labels are the same in Neon", async ({ page }) => {
  const story = example();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) => ({ ...scene, color: "#abcdef" })),
  });
  await button(page, "Colour of Home").click();
  await row(page, "Ash").click({ position: { x: 100, y: 4 } });
  await expect(sheet(page).getByRole("status").last()).toHaveText("Colour: another one");
  await expect(labels(page).locator('[aria-pressed="true"]')).toHaveCount(0);
  expect(await own(row(page, "Ash"))).toBe("#abcdef");
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: "Neon" }).check();
  await page.keyboard.press("Escape");
  await expect(button(sheet(page), "Teal")).toHaveCSS("background-color", "rgb(189, 244, 231)");
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("a finger colours a tag at 320 pixels", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openScenes(page, labelled());
    await view(page, "Tags").tap();
    await page.locator("button[data-tag]", { hasText: "Mara" }).tap();
    const details = page.getByRole("region", { name: "The tag Mara" });
    await button(details, "Colour: Blue, as its type").tap();
    await button(details, "Deep purple").tap();
    await expect(button(details, "Colour: Deep purple")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page);
  });
});
