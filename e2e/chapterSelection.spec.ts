import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { bands } from "./chaptersOnWheel.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const CUT = { ...example().chapters[0], id: "ccut", title: "Cut" };
const LATER = { ...example().chapters[0], id: "clater", title: "Later" };

/** Arrival, Storm and Home in the book, and Cut with Mist, Later and Fog outside it. */
const story = () => ({
  ...example(),
  unplacedChapters: [CUT, LATER],
  scenes: example().scenes.map((each) =>
    each.title === "Mist" ? { ...each, chapter: "ccut" } : each,
  ),
});
async function openWheel(page: Page, shown: Parameters<typeof openScenes>[1] = story()) {
  await openScenes(page, shown);
  await page.getByRole("tab", { name: "Wheel" }).click();
}
const all = (page: Page) => page.locator("[role=option][data-band]");
const band = (page: Page, name: string) => all(page).filter({ hasText: name });
const chosen = (page: Page) => page.locator("[role=option][data-band][aria-selected=true]");
const scene = (page: Page, name: string) => page.getByRole("option", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const click = (page: Page, name: string, modifiers: ("Shift" | "ControlOrMeta")[] = []) =>
  band(page, name).locator("text").first().click({ modifiers });

async function expectChosen(page: Page, ...names: string[]) {
  await expect(chosen(page)).toHaveText(names.map((name) => new RegExp(name)));
  // A thick outline says it too, for whoever doesn't see the colour.
  await expect(page.locator("[data-selected-band]")).toHaveCount(names.length);
}

/** Nothing was done that Undo could take back. */
async function expectUntouched(page: Page) {
  await button(page, "Menu").click();
  await expect(page.getByRole("menuitem", { name: /^Undo/ })).toBeDisabled();
  await page.keyboard.press("Escape");
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1100 });
});

test("a click selects one chapter, and with a key several, in the order of the book", async ({
  page,
}) => {
  await openWheel(page);
  await expect(button(page, "Scene actions")).toHaveAttribute("aria-disabled", "true");
  await click(page, "Storm");
  await expectChosen(page, "Storm");
  await expect(page.locator("[data-scene][aria-selected=true]")).toHaveCount(0);
  await expect(page.getByRole("region", { name: /Inspector/ })).toHaveCount(0);
  await expect(button(page, "Chapter actions")).toBeEnabled();
  await expect(button(page, "Scene actions")).toHaveCount(0);
  await expectAccessible(page);

  await click(page, "Cut", ["ControlOrMeta"]);
  await expectChosen(page, "Storm", "Cut");
  await click(page, "Storm", ["ControlOrMeta"]);
  await expectChosen(page, "Cut");
  // From the last one that was clicked without Shift, from one ring to the other.
  await click(page, "Storm");
  await click(page, "Later", ["Shift"]);
  await expectChosen(page, "Storm", "Home", "Cut", "Later");
  await click(page, "Arrival", ["Shift"]);
  await expectChosen(page, "Arrival", "Storm");
  await expectAccessible(page);

  await page.keyboard.press("Escape");
  await expectChosen(page);
  await expect(button(page, "Scene actions")).toHaveAttribute("aria-disabled", "true");
  await click(page, "Home");
  const { x, y } = (await page.getByRole("group", { name: "Wheel", exact: true }).boundingBox())!;
  await page.mouse.click(x + 3, y + 3);
  await expectChosen(page);
  await expectUntouched(page);
});

test("scenes and chapters are never selected together", async ({ page }) => {
  await openWheel(page);
  await scene(page, "Ash").click();
  await scene(page, "Rose").click({ modifiers: ["ControlOrMeta"] });
  await expect(button(page, "Scene actions")).not.toHaveAttribute("aria-disabled", "true");
  // Also with the key that adds to what is selected.
  await click(page, "Storm", ["ControlOrMeta"]);
  await expectChosen(page, "Storm");
  await expect(page.locator("[data-scene][aria-selected=true]")).toHaveCount(0);
  // The keys for scenes do nothing to the ones that were selected.
  await page.keyboard.press("Delete");
  await page.keyboard.press("u");
  await expect(scene(page, "Ash")).toBeVisible();
  await expectChosen(page, "Storm");

  await scene(page, "Ash").click({ modifiers: ["ControlOrMeta"] });
  await expectChosen(page);
  await expect(scene(page, "Ash")).toHaveAttribute("aria-selected", "true");
  await button(page, "Scene actions").click();
  await expect(page.getByRole("menu", { name: "Scene" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expectUntouched(page);
});

test("the keys select, add, extend and clear", async ({ page }) => {
  await openWheel(page);
  await band(page, "Arrival").focus();
  await expectChosen(page);
  await page.keyboard.press("ArrowRight");
  await expectChosen(page, "Arrival");
  await page.keyboard.press("ArrowRight");
  await expectChosen(page, "Storm");
  await expect(band(page, "Storm")).toBeFocused();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await expectChosen(page, "Storm", "Home", "Cut");
  await expect(band(page, "Cut")).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("End");
  await expectChosen(page, "Later");
  // It stops at the end.
  await page.keyboard.press("ArrowRight");
  await expectChosen(page, "Later");

  await page.keyboard.press("Home");
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("Alt+ArrowDown");
  await expect(band(page, "Home")).toBeFocused();
  await expectChosen(page, "Arrival");
  await page.keyboard.press("Space");
  await expectChosen(page, "Arrival", "Home");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expectChosen(page, "Arrival");
  await expectUntouched(page);
});

test("the button opens the menu that a right-click opens, and gets the focus back", async ({
  page,
}) => {
  await openWheel(page);
  const names = async () => {
    const texts = await page.getByRole("menuitem").allTextContents();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    return texts;
  };
  await band(page, "Storm").locator("text").click({ button: "right" });
  await expect(page.getByRole("menu", { name: "Chapter" })).toBeVisible();
  // What the menu is about is selected.
  await expectChosen(page, "Storm");
  const byPointer = await names();
  expect(byPointer).toContain("Move earlier");
  const actions = button(page, "Chapter actions");
  await actions.click();
  await expect(actions).toHaveAttribute("aria-expanded", "true");
  expect(await names()).toEqual(byPointer);
  await expect(actions).toBeFocused();
  await expect(actions).toHaveAttribute("aria-expanded", "false");

  await actions.press("Enter");
  await item(page, "Move to…").press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(actions).toBeFocused();
  await band(page, "Home").locator("text").dblclick();
  await expect(page.getByRole("region", { name: "Chapter Inspector" })).toBeVisible();
});

test("the menu of several has only what is for all of them", async ({ page }) => {
  await openWheel(page);
  await click(page, "Arrival");
  await click(page, "Cut", ["ControlOrMeta"]);
  await band(page, "Arrival").locator("text").click({ button: "right" });
  await expectChosen(page, "Arrival", "Cut");
  await expect(page.getByRole("menuitem")).toHaveText([
    "Create narrative relationship…",
    /^Change colour of 2 chapters/,
    "Delete 2 chapters…",
  ]);
  await expectAccessible(page);
  await page.getByRole("menuitem", { name: /^Change colour of 2 chapters/ }).press("Enter");
  await page.getByRole("menuitemradio", { name: "Deep pink" }).press("Enter");
  await expect(page.locator('[data-band][data-paint="own"]')).toHaveCount(2);
  await expectChosen(page, "Arrival", "Cut");
  await chooseInMenu(page, "Undo");
  await expect(page.locator('[data-band][data-paint="own"]')).toHaveCount(0);

  // Another one isn't part of the group.
  await band(page, "Storm").locator("text").click({ button: "right" });
  await expect(item(page, "Move to…")).toBeVisible();
  await expectChosen(page, "Storm");
});

test("by name and with keys alone, two chapters are reached, selected and coloured", async ({
  page,
}) => {
  await openWheel(page);
  const arrival = page
    .getByRole("listbox", { name: "Chapters", exact: true })
    .getByRole("option", { name: "Arrival, 2 scenes" });
  await tabTo(page, arrival);
  await page.keyboard.press("Space");
  await page.keyboard.press("Shift+ArrowRight");
  const storm = page.getByRole("option", { name: "Storm, 1 scene", exact: true });
  await expect(storm).toBeFocused();
  await expect(arrival).toHaveAttribute("aria-selected", "true");
  await expect(storm).toHaveAttribute("aria-selected", "true");
  await tabTo(page, button(page, "Chapter actions"));
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menu", { name: "Chapter" }).getByRole("menuitem").first(),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: /^Change colour of 2 chapters/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-band][data-paint="own"]')).toHaveCount(2);
  await expect(button(page, "Chapter actions")).toBeFocused();
});

test("after deleting, the focus is beside the first of them, whichever had the menu", async ({
  page,
}) => {
  await openWheel(page);
  for (const last of ["Arrival", "Home"]) {
    // oxlint-disable no-await-in-loop -- one after the other
    await click(page, "Arrival");
    await click(page, "Home", ["ControlOrMeta"]);
    await band(page, last).press("Enter");
    await item(page, "Delete 2 chapters…").press("Enter");
    await button(page, "Delete 2 chapters").press("Enter");
    // It is alone in the book then, and has no band.
    await expect(bands(page)).toHaveCount(0);
    await chooseInMenu(page, "Undo");
    await expect(bands(page)).toHaveCount(3);
    await page.keyboard.press("Escape");
    // oxlint-enable no-await-in-loop
  }
  await click(page, "Cut");
  await click(page, "Arrival", ["ControlOrMeta"]);
  await band(page, "Cut").press("Enter");
  await item(page, "Delete 2 chapters…").press("Enter");
  await button(page, "Delete 2 chapters").press("Enter");
  await expect(band(page, "Storm")).toBeFocused();
});

test("several are deleted after one question, and one Undo brings them back", async ({ page }) => {
  await openWheel(page);
  await click(page, "Arrival");
  await click(page, "Storm", ["Shift"]);
  await button(page, "Chapter actions").press("Enter");
  await item(page, "Delete 2 chapters…").press("Enter");
  const question = page.getByRole("dialog", { name: "Delete 2 chapters?" });
  await expect(question).toContainText("“Arrival” and “Storm”.");
  await expect(question).toContainText("Their 3 scenes stay");
  await expectAccessible(page);
  await button(page, "Cancel").press("Enter");
  await expect(button(page, "Chapter actions")).toBeFocused();
  await expectChosen(page, "Arrival", "Storm");
  await button(page, "Chapter actions").press("Enter");
  await item(page, "Delete 2 chapters…").press("Enter");
  await button(page, "Delete 2 chapters").press("Enter");
  await expect(
    page.getByRole("group", { name: "Unplaced scenes" }).getByRole("option"),
  ).toHaveCount(5);
  await expectChosen(page);
  await expect(button(page, "Scene actions")).toHaveAttribute("aria-disabled", "true");
  await chooseInMenu(page, "Undo");
  await expect(bands(page)).toHaveCount(3);
  await expect(
    page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option"),
  ).toHaveCount(3);
});

test("the book keeps a chapter, so all of them can't be deleted", async ({ page }) => {
  await openWheel(page);
  await click(page, "Arrival");
  await click(page, "Cut", ["Shift"]);
  await band(page, "Storm").press("Enter");
  await expect(item(page, "Delete 4 chapters…")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(band(page, "Storm")).toBeFocused();
});

test("in a play they are acts", async ({ page }) => {
  await openWheel(page, { ...story(), kind: "play" });
  await click(page, "Storm");
  await click(page, "Home", ["Shift"]);
  await button(page, "Act actions").click();
  await expect(item(page, "Delete 2 acts…")).toBeVisible();
});

test("dragging a selected chapter still moves it, and only that one", async ({ page }) => {
  await openWheel(page);
  await click(page, "Arrival");
  await click(page, "Storm", ["ControlOrMeta"]);
  await band(page, "Arrival").focus();
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expect(bands(page)).toHaveText([/Storm/, /Arrival/, /Home/]);
  await expectChosen(page, "Storm", "Arrival");
  const box = async (name: string) => (await band(page, name).locator("text").boundingBox())!;
  const [from, to] = [await box("Arrival"), await box("Home")];
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y + 20);
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(bands(page)).not.toHaveText([/Storm/, /Arrival/, /Home/]);
  await expectChosen(page, "Storm", "Arrival");
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 740 } });

  test("a tap selects, and the button has the menu", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await openWheel(page);
    await band(page, "Storm").locator("text").first().tap();
    await expectChosen(page, "Storm");
    const actions = button(page, "Chapter actions");
    const { x, width } = (await actions.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
    await actions.tap();
    await expect(item(page, "Chapter Inspector")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await scene(page, "Ash").tap();
    await expectChosen(page);
    await expect(button(page, "Scene actions")).toBeVisible();
  });

  test("taps alone select several, and do something to all of them", async ({ page }) => {
    await openWheel(page);
    const tap = (name: string) => band(page, name).locator("text").first().tap();
    await tap("Storm");
    await button(page, "Chapter actions").tap();
    await item(page, "Select several chapters").tap();
    await expectSaid(page, "Each chapter that you press is added or taken out.");
    await tap("Arrival");
    await tap("Home");
    await expectChosen(page, "Arrival", "Storm", "Home");
    await tap("Arrival");
    await expectChosen(page, "Storm", "Home");
    await expectAccessible(page, ["target-size"]);
    await button(page, "Chapter actions").tap();
    await item(page, "Delete 2 chapters…").tap();
    await button(page, "Cancel").tap();
    // It ends with the selection.
    await tap("Storm");
    await tap("Home");
    await expectChosen(page);
    await tap("Arrival");
    await tap("Home");
    await expectChosen(page, "Home");
  });
});
