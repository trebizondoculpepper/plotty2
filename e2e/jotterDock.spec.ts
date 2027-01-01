import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseIn, expectOn, expectOptions, inspectorNamed, inspectorTab } from "./inspector.ts";
import { addNote, newNote, notesIn } from "./jotterNotes.ts";
import { example, openScenes } from "./scenes.ts";

const jotter = (page: Page) => inspectorNamed(page, /^Jotter$/);
const options = (page: Page) => button(page, "Options: Jotter");
const scene = (page: Page, id: string) => page.locator(`[data-scene="${id}"]`).first();
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

async function box(part: Locator) {
  const found = await part.boundingBox();
  if (!found) throw new Error("It doesn’t show");
  return found;
}

const FLOATING = ["Dock at the left", "Dock at the right", "Collapse", "Keep across tabs"];
const DOCKED = ["Move to the right", "Float over the page", "Collapse", "Keep across tabs"];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
});

test("with the keys it docks at either side and floats again, with what is being written", async ({
  page,
}) => {
  await openScenes(page, example());
  await scene(page, "sash").click();
  await button(page, "Jotter").press("Enter");
  // It floats, although a new Inspector docks.
  expect(await box(jotter(page))).toMatchObject({ x: 16, width: 310 });
  await expectOptions(options(page), FLOATING);
  await expectOn(options(page), "Keep across tabs", true);

  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .press("Enter");
  await page.keyboard.type("Is it ");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("dusk");
  await chooseIn(options(page), "Dock at the left");
  await expectSaid(page, "Jotter is at the left now.");
  await expect(options(page)).toBeFocused();
  expect((await box(jotter(page))).x).toBe(0);
  expect((await box(page.getByRole("main"))).x).toBeGreaterThan(300);
  await expectOptions(options(page), DOCKED);
  await expect(newNote(jotter(page)).locator("strong, b")).toHaveText("dusk");
  await expectAccessible(page);

  // The caret is where it was, and so is the format.
  await newNote(jotter(page)).focus();
  await page.keyboard.type("?");
  await expect(newNote(jotter(page)).locator("strong, b")).toHaveText("dusk?");
  await chooseIn(options(page), "Move to the right");
  expect((await box(jotter(page))).x).toBeGreaterThan(900);
  await jotter(page).getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(notesIn(jotter(page))).toHaveText(["Is it dusk?"]);

  await chooseIn(options(page), "Collapse");
  await expectSaid(page, "Jotter is collapsed.");
  expect((await box(jotter(page))).width).toBeLessThan(60);
  await expect(button(page, "Jotter")).toHaveAttribute("aria-expanded", "false");
  await expectAccessible(page);
  await chooseIn(options(page), "Expand");
  await expect(notesIn(jotter(page))).toHaveText(["Is it dusk?"]);
  await chooseIn(options(page), "Float over the page");
  await expectSaid(page, "Jotter floats now.");
  expect(await box(jotter(page))).toMatchObject({ x: 16, width: 310 });
  await expect(notesIn(jotter(page))).toHaveText(["Is it dusk?"]);
  await button(page, "Close Jotter").press("Enter");
  await expect(button(page, "Jotter")).toBeFocused();
});

test("it opens where it stood last, also when the page opens again", async ({ page }) => {
  await openScenes(page, example());
  await button(page, "Jotter").click();
  await chooseIn(options(page), "Dock at the left", "click");
  await button(page, "Close Jotter").click();
  await expect(jotter(page)).toHaveCount(0);
  await button(page, "Jotter").click();
  await expect(jotter(page)).toBeFocused();
  expect((await box(jotter(page))).x).toBe(0);
  await page.reload();
  await expect(jotter(page)).toBeVisible();
  await expect(jotter(page)).not.toBeFocused();
  expect((await box(jotter(page))).x).toBe(0);

  await chooseIn(options(page), "Float over the page");
  await jotter(page).getByRole("button", { name: "JOTTER", exact: true }).press("ArrowRight");
  await page.reload();
  await expect(jotter(page)).toBeVisible();
  expect((await box(jotter(page))).x).toBe(36);
});

test("it shows in every view, or only in one and keeps what was begun there", async ({ page }) => {
  await openScenes(page, example());
  await button(page, "Jotter").click();
  await view(page, "Text").click();
  await expect(jotter(page)).toBeVisible();
  await view(page, "Scenes").click();
  await jotter(page)
    .getByRole("button", { name: /^Add note on / })
    .click();
  await page.keyboard.type("Slower");
  await chooseIn(options(page), "Keep across tabs");
  await expectSaid(page, "“Keep across tabs” is off for Jotter.");
  await view(page, "Text").click();
  await expect(jotter(page)).toBeHidden();
  await expect(button(page, "Jotter")).toHaveAttribute("aria-expanded", "false");
  await view(page, "Scenes").click();
  await expect(newNote(jotter(page))).toHaveText("Slower");
  await view(page, "Text").click();
  // The button brings the same one here.
  await button(page, "Jotter").click();
  await expect(jotter(page)).toBeFocused();
  await expect(newNote(jotter(page))).toHaveText("Slower");
  await expect(jotter(page)).toHaveCount(1);
});

test("it takes turns with an Inspector in one dock, also where only one may be open", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("plotty.device.inspectors-single", "on"));
  await openScenes(page, example());
  await button(page, "Jotter").click();
  await chooseIn(options(page), "Dock at the right");
  const open = async (name: string) => {
    await page.getByRole("row", { name, exact: true }).focus();
    await page.keyboard.press("Enter");
  };
  await open("Ash");
  const ash = inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
  await expect(ash).toBeVisible();
  await expect(jotter(page)).toBeHidden();
  await expect(button(page, "Jotter")).toHaveAttribute("aria-expanded", "false");
  await expectAccessible(page);
  await inspectorTab(page, "right", "Jotter").click();
  await expect(jotter(page)).toBeVisible();
  await expect(ash).toBeHidden();
  // Another scene takes the place of the first, and not that of the Jotter.
  await open("Snow");
  await expect(inspectorNamed(page, /^Scene Inspector: .* Snow$/)).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Inspectors on the right" })).toContainText(
    "Jotter",
  );
  await button(page, "Jotter").click();
  await expect(jotter(page)).toBeFocused();
  await button(page, "Close Jotter").click();
  await expect(inspectorNamed(page, /^Scene Inspector: .* Snow$/)).toBeVisible();
});

test("Escape in the page closes an Inspector that is open before it", async ({ page }) => {
  await openScenes(page, example());
  await page.getByRole("row", { name: "Ash", exact: true }).focus();
  await page.keyboard.press("Enter");
  const ash = inspectorNamed(page, "Scene Inspector: Chapter 1, Scene 1 — Ash");
  await expect(ash).toBeVisible();
  await button(page, "Jotter").click();
  await view(page, "Scenes").focus();
  await page.keyboard.press("Escape");
  await expect(ash).toHaveCount(0);
  await expect(jotter(page)).toBeVisible();
  await view(page, "Scenes").focus();
  await page.keyboard.press("Escape");
  await expect(jotter(page)).toHaveCount(0);
});

test("dragging its title takes it out of the dock", async ({ page }) => {
  await openScenes(page, example());
  await button(page, "Jotter").click();
  await chooseIn(options(page), "Dock at the left");
  const title = await box(jotter(page).getByRole("heading", { level: 2 }));
  await page.mouse.move(title.x + 30, title.y + 10);
  await page.mouse.down();
  await page.mouse.move(title.x + 330, title.y + 110, { steps: 5 });
  await page.mouse.up();
  expect(await box(jotter(page))).toMatchObject({ width: 310, height: 330 });
  expect((await box(jotter(page))).x).toBeGreaterThan(200);
});

test("at 320 pixels it is in the dock at the bottom, and goes back in a wider window", async ({
  page,
}) => {
  await openScenes(page, example());
  await button(page, "Jotter").click();
  await addNote(jotter(page), "Slower");
  await page.setViewportSize({ width: 320, height: 800 });
  await expect.poll(async () => (await box(jotter(page))).x).toBe(0);
  const { y, width, height } = await box(jotter(page));
  expect([width, y + height]).toEqual([320, 800]);
  await expectOptions(options(page), ["Collapse", "Keep across tabs"]);
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await chooseIn(options(page), "Collapse");
  expect((await box(jotter(page))).height).toBeLessThan(60);
  await chooseIn(options(page), "Expand");
  await page.setViewportSize({ width: 1400, height: 900 });
  await expect.poll(async () => (await box(jotter(page))).x).toBe(16);
  await expect(notesIn(jotter(page))).toHaveText(["Slower"]);
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });

  test("a finger docks it, lets it float and closes it", async ({ page }) => {
    await openScenes(page, example());
    await button(page, "Jotter").tap();
    await chooseIn(options(page), "Dock at the right", "tap");
    expect((await box(jotter(page))).x).toBeGreaterThan(900);
    await chooseIn(options(page), "Float over the page", "tap");
    expect((await box(jotter(page))).x).toBe(16);
    await button(page, "Close Jotter").tap();
    await expect(jotter(page)).toHaveCount(0);
  });
});
