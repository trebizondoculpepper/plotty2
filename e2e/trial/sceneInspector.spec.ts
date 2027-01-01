import { chooseIn, optionsOf } from "../inspector.ts";
import { expect, test, type Page } from "@playwright/test";
import { openBlank, chooseInMenu, undoAll } from "../open.ts";
import { expectAccessible } from "../accessible.ts";

const panel = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const field = (page: Page, name: string) => panel(page).getByRole("textbox", { name, exact: true });
const combo = (page: Page, name: string) => panel(page).getByRole("combobox", { name });
const button = (page: Page, name: string) => panel(page).getByRole("button", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("row", { name });
const tag = (page: Page, name: string) => panel(page).getByRole("listitem", { name });
const openButton = (page: Page) =>
  page.getByRole("button", { name: "Scene Inspector", exact: true });
const heading = (page: Page) => panel(page).getByRole("heading", { level: 2 });

async function drag(page: Page, from: { x: number; y: number }, right: number, down: number) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + right / 2, from.y + down / 2);
  await page.mouse.move(from.x + right, from.y + down);
  await page.mouse.up();
}

async function placeOf(page: Page) {
  const box = await panel(page).boundingBox();
  if (!box) throw new Error("The window isn't there");
  return box;
}

/** Opens a scene, with the window beside the list. */
async function open(page: Page, name: string) {
  await row(page, name).focus();
  await page.keyboard.press("Enter");
  await toTheRight(page);
}

/** The same with the window that goes to each scene that is clicked. */
async function openFollowing(page: Page, name: string) {
  await row(page, name).click({ position: { x: 5, y: 5 } });
  await openButton(page).click();
  await toTheRight(page);
}

async function toTheRight(page: Page) {
  await expect(field(page, "Title")).toBeFocused();
  const { x, y } = await placeOf(page);
  if (x < 600) await drag(page, { x: x + 100, y: y + 20 }, 660 - x, 0);
}

/** Long enough for the next change to be a step of its own for Undo. */
async function pause(page: Page) {
  await page.clock.runFor(1000);
}

async function addTag(page: Page, name: string) {
  await combo(page, "+ tag").fill(name);
  await page.keyboard.press("Enter");
  await expect(tag(page, name)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Add a scene" }).click();
  await pause(page);
});

test("without a scene it says what to do, and it follows each click", async ({ page }) => {
  await openButton(page).click();
  await expect(panel(page)).toContainText("Click a scene to edit it here.");
  await expectAccessible(page);
  await button(page, "Close Scene Inspector").click();
  await expect(openButton(page)).toBeFocused();

  await openFollowing(page, "Scene 1");
  await field(page, "Title").fill("The storm");
  await field(page, "Précis").click();
  await page.keyboard.type("Fog comes in.");
  await row(page, "Scene 2").click({ position: { x: 5, y: 5 } });
  await expect(field(page, "Title")).toHaveValue("Scene 2");
  await expect(field(page, "Précis")).toHaveText("");
  await row(page, "The storm").click({ position: { x: 5, y: 5 } });
  await expect(field(page, "Title")).toHaveValue("The storm");
  await expect(field(page, "Précis")).toHaveText("Fog comes in.");
  await expectAccessible(page);
});

test("tags can be added, changed and taken off", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  await addTag(page, "Mara");
  await addTag(page, "Fog");
  await combo(page, "+ tag").fill(" mara ");
  await page.keyboard.press("Enter");
  await expect(combo(page, "+ tag")).toHaveValue("");
  await expect(panel(page).getByRole("region", { name: "Tags" }).getByRole("listitem")).toHaveCount(
    2,
  );
  await combo(page, "+ tag").fill("  ");
  await page.keyboard.press("Enter");

  const strength = tag(page, "Mara").getByRole("textbox", { name: "Intensity" });
  await expect(strength).toHaveValue("1");
  for (const [typed, kept] of [
    ["0", "0"],
    ["-2,5", "-2.5"],
    ["", "1"],
  ]) {
    await strength.fill(typed);
    await page.keyboard.press("Enter");
    await expect(strength).toHaveValue(kept);
  }
  await strength.fill("9");
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("alert")).toHaveText("From -5 to 5, in steps of 0.5.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(strength).toHaveValue("1");

  const role = tag(page, "Mara").getByRole("combobox", { name: "Role in this scene" });
  await role.fill("sees the light");
  await page.keyboard.press("Tab");
  await button(page, "Untag Fog").click();
  await expect(tag(page, "Fog")).toHaveCount(0);
  await expect(combo(page, "+ tag")).toBeFocused();

  // Another scene has the tag with a role of its own.
  await row(page, "Scene 2").click({ position: { x: 5, y: 5 } });
  await expect(tag(page, "Mara")).toHaveCount(0);
  await addTag(page, "Mara");
  await expect(role).toHaveValue("");
  await row(page, "Scene 1").click({ position: { x: 5, y: 5 } });
  await expect(role).toHaveValue("sees the light");
});

test("the main text is folded while it is empty, and never folds by itself", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  await expect(panel(page)).toContainText("Write the main text, if you like");
  await expect(field(page, "Main text")).toHaveCount(0);
  await button(page, "Main text").click();
  await field(page, "Main text").click();
  await page.keyboard.type("The bell rang.");
  await expect(button(page, "Main text — 3 words")).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await expect(field(page, "Main text")).toBeFocused();
  await page.keyboard.type("Once.");
  await expectAccessible(page);

  await button(page, "Main text — 1 word").click();
  await expect(field(page, "Main text")).toHaveCount(0);
  // Folded for every scene that has a text, and nothing is lost.
  await row(page, "Scene 2").click({ position: { x: 5, y: 5 } });
  await row(page, "Scene 1").click({ position: { x: 5, y: 5 } });
  await expect(field(page, "Main text")).toHaveCount(0);
  await button(page, "Main text — 1 word").click();
  await expect(field(page, "Main text")).toHaveText("Once.");
});

test("a scene can be placed, moved and unplaced", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  await expect(heading(page)).toHaveText("Unplaced — Scene 1");
  await expect(button(page, "Move one place later")).toHaveCount(0);
  await combo(page, "Chapter").selectOption({ index: 1 });
  await expect(heading(page)).toHaveText("Chapter 1, Scene 1 — Scene 1");
  await expect(button(page, "Move one place later")).toHaveAttribute("aria-disabled", "true");
  await row(page, "Scene 2").click({ position: { x: 5, y: 5 } });
  await combo(page, "Chapter").selectOption({ index: 1 });
  await pause(page);
  await button(page, "Move one place earlier").click();
  const titles = page.getByRole("grid").locator("td:first-child");
  await expect(titles).toHaveText(["Scene 2", "Scene 1", "Scene 3"]);
  await expect(heading(page)).toHaveText("Chapter 1, Scene 1 — Scene 2");
  await expect(button(page, "Move one place earlier")).toBeFocused();
  await chooseInMenu(page, "Undo");
  await expect(titles).toHaveText(["Scene 1", "Scene 2", "Scene 3"]);
  await expect(heading(page)).toHaveText("Chapter 1, Scene 2 — Scene 2");
  await combo(page, "Chapter").selectOption("Unplaced");
  await expect(heading(page)).toHaveText("Unplaced — Scene 2");
});

test("a scene has an importance and a target, whatever its tags and its text", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  const importance = combo(page, "Importance");
  const target = field(page, "Target words");
  await expect(importance.getByRole("option")).toHaveText([
    "1 Minor",
    "2 Standard",
    "3 Major",
    "4 Pivotal",
  ]);
  await expect(importance).toHaveValue("2");
  await expect(target).toHaveValue("");
  await addTag(page, "Mara");
  await pause(page);

  await importance.focus();
  await page.keyboard.type("4");
  await expect(importance).toHaveValue("4");
  await pause(page);
  await target.fill("1500");
  await page.keyboard.press("Enter");
  await expect(target).toHaveValue("1,500");
  await expect(tag(page, "Mara").getByRole("textbox", { name: "Intensity" })).toHaveValue("1");
  await pause(page);
  await button(page, "Main text").click();
  await field(page, "Main text").click();
  await page.keyboard.type("Fog comes in.");
  await expect(target).toHaveValue("1,500");
  await expectAccessible(page);

  // Another scene has its own.
  await row(page, "Scene 2").click({ position: { x: 5, y: 5 } });
  await expect(importance).toHaveValue("2");
  await expect(target).toHaveValue("");
  await row(page, "Scene 1").click({ position: { x: 5, y: 5 } });
  await expect(importance).toHaveValue("4");

  await pause(page);
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Undo");
  await expect(target).toHaveValue("");
  await expect(importance).toHaveValue("4");
  await chooseInMenu(page, "Undo");
  await expect(importance).toHaveValue("2");
});

test("a target that is no number of words is refused, and an empty one is none", async ({
  page,
}) => {
  await open(page, "Scene 1");
  const target = field(page, "Target words");
  const before = await target.boundingBox();
  await target.fill("many");
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("alert")).toHaveText(
    "Type a whole number of words, up to 1,000,000.",
  );
  // The message doesn't push the field away.
  expect(await target.boundingBox()).toEqual(before);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(panel(page).getByRole("alert")).toHaveCount(0);
  await expect(target).toHaveValue("");
  await target.fill("0");
  await page.keyboard.press("Tab");
  await expect(target).toHaveValue("0");
  await target.fill("");
  await page.keyboard.press("Tab");
  await expect(target).toHaveValue("");
});

test("importance and target are there after a refresh", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  await combo(page, "Importance").selectOption("3 Major");
  await field(page, "Target words").fill("800");
  await page.keyboard.press("Enter");
  await pause(page);
  await pause(page);
  await page.reload();
  await row(page, "Scene 1").click({ position: { x: 5, y: 5 } });
  await expect(combo(page, "Importance")).toHaveValue("3");
  await expect(field(page, "Target words")).toHaveValue("800");
});

test("deleting needs a second click, closes the window and can be undone", async ({ page }) => {
  await open(page, "Scene 2");
  await addTag(page, "Mara");
  await pause(page);
  await button(page, "Delete this scene").click();
  await button(page, "Delete scene?").click();
  await expect(panel(page)).toHaveCount(0);
  await expect(row(page, "Scene 2")).toHaveCount(0);
  await expect(openButton(page)).toBeFocused();
  await chooseInMenu(page, "Undo");
  await openButton(page).click();
  await expect(field(page, "Title")).toHaveValue("Scene 2");
  await expect(tag(page, "Mara")).toBeVisible();
});

test("changes can be undone, also while the window shows them", async ({ page }) => {
  await openFollowing(page, "Scene 1");
  await field(page, "Title").fill("The storm");
  await pause(page);
  await field(page, "Précis").click();
  await page.keyboard.type("Fog");
  await pause(page);
  await addTag(page, "Mara");
  await chooseInMenu(page, "Undo");
  await expect(tag(page, "Mara")).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(field(page, "Précis")).toHaveText("");
  await chooseInMenu(page, "Undo");
  await expect(field(page, "Title")).toHaveValue("Scene 1");
  // Back to before there was a scene.
  await undoAll(page);
  await expect(panel(page)).toContainText("Click a scene to edit it here.");
});

test("the focus goes back to the scene, and Escape first gives up what was typed", async ({
  page,
}) => {
  await open(page, "Scene 2");
  await addTag(page, "Mara");
  await tag(page, "Mara").getByRole("textbox", { name: "Intensity" }).fill("3");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(row(page, "Scene 2")).toBeFocused();
  await expect(row(page, "Scene 2")).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(field(page, "Title")).toBeFocused();
  await page.keyboard.press("Escape");
  await openButton(page).click();
  await row(page, "Scene 3").click({ position: { x: 5, y: 5 } });
  // From outside, Escape closes the window first, and then clears the selection.
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(openButton(page)).toBeFocused();
  await expect(row(page, "Scene 3")).toHaveAttribute("aria-selected", "true");
  await row(page, "Scene 3").focus();
  await page.keyboard.press("Escape");
  await expect(row(page, "Scene 3")).toHaveAttribute("aria-selected", "false");
});

test("taken out of its dock it floats within reach, and its place is remembered", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 720 });
  await openButton(page).click();
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  await expect.poll(() => placeOf(page)).toEqual({ x: 24, y: 240, width: 560, height: 480 });
  await drag(page, { x: 100, y: 260 }, 100, -100);
  await expect.poll(() => placeOf(page)).toEqual({ x: 124, y: 140, width: 560, height: 480 });
  await drag(page, { x: 672, y: 608 }, -100, 40);
  await expect.poll(() => placeOf(page)).toEqual({ x: 124, y: 140, width: 460, height: 520 });
  await drag(page, { x: 300, y: 160 }, -2000, -2000);
  await expect.poll(() => placeOf(page)).toMatchObject({ x: -380, y: 0 });

  await page.reload();
  await expect(panel(page)).toBeVisible();
  await expect(page.locator("body")).toBeFocused();
  await chooseIn(optionsOf(page, "Scene Inspector"), "Float over the page", "click");
  await expect.poll(() => placeOf(page)).toEqual({ x: -380, y: 0, width: 460, height: 520 });

  // With the keys alone.
  await heading(page).getByRole("button").focus();
  for (let i = 0; i < 20; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  await button(page, "Size of Scene Inspector").focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowUp");
  await expect.poll(() => placeOf(page)).toEqual({ x: 20, y: 20, width: 440, height: 500 });

  // A smaller screen moves it for as long as it is small.
  await drag(page, { x: 100, y: 40 }, 690, 0);
  await page.setViewportSize({ width: 780, height: 400 });
  await expect.poll(() => placeOf(page)).toEqual({ x: 340, y: 0, width: 440, height: 400 });
  await page.setViewportSize({ width: 900, height: 720 });
  await expect.poll(() => placeOf(page)).toEqual({ x: 710, y: 20, width: 440, height: 500 });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a scene can be edited by touch, and the window fits", async ({ page }) => {
    await row(page, "Scene 1").tap({ position: { x: 5, y: 5 } });
    await openButton(page).tap();
    await expect.poll(() => placeOf(page)).toEqual({ x: 0, y: 320, width: 390, height: 480 });
    await addTag(page, "A tag with a very long name that needs more than one line");
    await combo(page, "Importance").selectOption("1 Minor");
    await field(page, "Target words").tap();
    await page.keyboard.type("250");
    await button(page, "Main text").tap();
    await expect(field(page, "Target words")).toHaveValue("250");
    await field(page, "Main text").tap();
    await page.keyboard.type("Fog");
    const extra = await panel(page).evaluate((element) =>
      Math.max(...Array.from(element.children, (part) => part.scrollWidth - part.clientWidth)),
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });
});
