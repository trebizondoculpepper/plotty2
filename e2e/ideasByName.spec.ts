import { chooseType } from "./tagType.ts";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openBlank } from "./open.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const said = (page: Page, words: string) =>
  expect(page.getByRole("status").filter({ hasText: words })).toHaveText(words);
const card = (page: Page, name: string) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name, exact: true });
const links = (page: Page) => page.getByRole("region", { name: "Links" });

async function open(page: Page) {
  // Two cards that land on each other by chance would leave too little of the lower one to press.
  await page.addInitScript(() => {
    const spots = [0.05, 0.05, 0.5, 0.05, 0.95, 0.05, 0.05, 0.6, 0.5, 0.6, 0.95, 0.6];
    let at = 0;
    Math.random = () => spots[at++ % spots.length];
  });
  await openBlank(page);
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
}

async function add(page: Page, ...ideas: readonly string[]) {
  const box = page.getByRole("textbox", { name: "New idea" });
  for (const words of ideas) {
    await box.fill(words);
    await box.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: `Idea added: ${words}` })).toHaveCount(
      1,
    );
  }
}

/** Links the idea that is selected to another one. */
async function link(page: Page, other: string, label: string) {
  await button(page, "Link to…").press("Enter");
  await page.getByRole("combobox", { name: "Link to" }).selectOption({ label: other });
  const words = page.getByRole("textbox", { name: "Words on the line, if you like" });
  await words.fill(label);
  await words.press("Enter");
}

test("an idea is made, linked with a label, and its connections are read and followed", async ({
  page,
}) => {
  await open(page);
  await add(page, "Midnight", "Slipper");
  await expect(card(page, "Midnight, Event")).toHaveAccessibleDescription(/^Not linked\. Enter/);
  await card(page, "Midnight, Event").press("Enter");
  await link(page, "Slipper", "deadline");
  await said(page, "Linked: Midnight and Slipper");
  await expect(card(page, "Midnight, Event")).toBeFocused();
  await expect(card(page, "Midnight, Event")).toHaveAccessibleDescription(
    /^Linked to 1 idea: Slipper, deadline\. Enter/,
  );
  await expectAccessible(page);

  const goTo = links(page).getByRole("button", { name: "Go to Slipper" });
  await expect(goTo).toHaveAccessibleDescription("Event.");
  await goTo.press("Enter");
  await expect(card(page, "Slipper, Event")).toBeFocused();
  await expect(card(page, "Slipper, Event")).toHaveAttribute("aria-pressed", "true");
  await expect(links(page).getByRole("button", { name: "Go to Midnight" })).toBeVisible();

  await links(page).getByRole("button", { name: "deadline Midnight" }).press("Enter");
  await button(page, "Delete link").press("Enter");
  await said(page, "Delete this link? The ideas stay. Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(button(page, "Delete link")).toBeFocused();
});

test("an idea becomes a tag of a type, and keeps its links", async ({ page }) => {
  await open(page);
  await add(page, "Cinderella", "Kindness repaid");
  await card(page, "Cinderella, Event").press("Enter");
  await link(page, "Kindness repaid", "hopes for");
  // The focus comes a moment after the window has gone.
  await expect(card(page, "Cinderella, Event")).toBeFocused();
  await links(page).getByRole("button", { name: "Go to Kindness repaid" }).press("Enter");
  await expect(card(page, "Kindness repaid, Event")).toBeFocused();
  await button(page, "Promote to tag").press("Enter");
  await said(page, "New tag made: Kindness repaid");
  await said(page, "Its type is Unknown.");
  await expect(button(page, "Promote to tag")).toBeFocused();
  await expect(card(page, "Kindness repaid, Event")).toHaveAttribute("aria-pressed", "true");

  const became = button(page, "Tag: Kindness repaid");
  await became.press("Enter");
  await chooseType(page, "Emotion");
  await page.keyboard.press("Escape");
  await expect(became).toBeFocused();
  await expect(became).toHaveAccessibleDescription("Type: Emotion");

  // The link is still there, and says what the idea became.
  await card(page, "Cinderella, Event").press("Enter");
  const goTo = links(page).getByRole("button", { name: "Go to Kindness repaid" });
  await expect(goTo).toHaveAccessibleDescription("Event. Tag: Kindness repaid, Emotion.");
  await goTo.press("Enter");
  await expect(card(page, "Kindness repaid, Event")).toBeFocused();
});

test("equal ideas are numbered, and a card moves by the names of others", async ({ page }) => {
  await page.setViewportSize({ width: 1700, height: 1000 });
  await open(page);
  await add(page, "Midnight", "Slipper", "Midnight");
  const second = card(page, "Midnight, 2 of 2, Event");
  await expect(card(page, "Midnight, 1 of 2, Event")).toBeVisible();
  await second.press("Enter");
  await button(page, "Move to…").press("Enter");
  await page.getByRole("combobox", { name: "Place" }).selectOption({ label: "Below" });
  await page
    .getByRole("combobox", { name: "Idea", exact: true })
    .selectOption({ label: "Slipper" });
  await button(page, "Move").press("Enter");
  await said(page, "Midnight, 2 of 2 moved: below Slipper.");
  await expect(second).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("status").filter({ hasText: "Midnight, 2 of 2 moved: " }),
  ).toHaveCount(1);

  await button(page, "Grid").press("Enter");
  await button(page, "Move to…").press("Enter");
  await page.getByRole("combobox", { name: "Place" }).selectOption({ label: "Before" });
  await page
    .getByRole("combobox", { name: "Idea", exact: true })
    .selectOption({ label: "Slipper" });
  await button(page, "Move").press("Enter");
  await said(page, "Midnight, 2 of 2 moved: 2 of 3, after Midnight, 1 of 2.");
  await expectAccessible(page);
});

test("retiring and deleting are said, and the focus stays near", async ({ page }) => {
  await open(page);
  await add(page, "Fog", "Shoe", "Clock");
  for (const name of ["Fog", "Shoe"]) {
    await card(page, `${name}, Event`).press("Enter");
    await button(page, "Retire").press("Enter");
    await said(page, `${name} retired.`);
  }
  const retired = page.getByRole("region", { name: "Retired" });
  await retired.getByRole("button", { name: "Unretire Fog" }).press("Enter");
  await said(page, "Fog is back on the board, without links.");
  await expect(retired.getByRole("button", { name: "Unretire Shoe" })).toBeFocused();

  await card(page, "Clock, Event").press("Enter");
  await button(page, "Delete").press("Enter");
  await said(page, "Delete this idea? Press again to confirm.");
  await page.keyboard.press("Escape");
  await expect(card(page, "Clock, Event")).toHaveAttribute("aria-pressed", "true");
  await button(page, "Delete").press("Enter");
  await button(page, "Sure?").press("Enter");
  await said(page, "Clock deleted. Undo brings it back.");
});

test("the sketch says how much is drawn, and the panel changes its width", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await open(page);
  await add(page, "Slipper");
  await card(page, "Slipper, Event").press("Enter");
  await expect(page.getByRole("img", { name: "Sketch of Slipper, empty" })).toBeVisible();
  // Drawing itself needs a pointer.
  const sheet = page.getByRole("img", { name: /^Sketch of/ });
  await sheet.click({ position: { x: 40, y: 40 } });
  await sheet.click({ position: { x: 90, y: 60 } });
  await expect(sheet).toHaveAccessibleName("Sketch of Slipper, 2 strokes");
  await button(page, "Undo the last stroke").press("Enter");
  await said(page, "Last stroke undone. 1 stroke left.");

  const width = async () => (await sheet.boundingBox())?.width ?? 0;
  const before = await width();
  await button(page, "Wider").press("Enter");
  expect(await width()).toBeGreaterThan(before);
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a card is moved, linked and promoted with taps", async ({ page }) => {
    await open(page);
    await add(page, "Midnight", "Slipper");
    await card(page, "Slipper, Event").tap();
    await button(page, "Move to…").tap();
    await page.getByRole("combobox", { name: "Idea", exact: true }).selectOption("Midnight");
    await button(page, "Move").tap();
    await said(page, "Slipper moved: right of Midnight.");
    await link(page, "Midnight", "lost at");
    await expectAccessible(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await button(page, "Promote to scene").tap();
    await said(page, "New unplaced scene made: Slipper");
  });
});
