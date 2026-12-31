import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { inspectIdea } from "./inspector.ts";
import { knowsAutosave, openBlank, chooseInMenu } from "./open.ts";
import { swipe } from "./touch.ts";

const board = (page: Page) => page.getByRole("region", { name: "Board" });
const card = (page: Page, words: string) =>
  board(page).getByRole("button", { name: new RegExp(`^${words}, `) });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const lines = (page: Page) => board(page).getByRole("img", { name: /^Link: / });
const links = (page: Page) => page.getByRole("region", { name: "Links" }).getByRole("listitem");
const label = (page: Page) => page.getByRole("textbox", { name: "Words on the line, if you like" });

async function add(page: Page, ...ideas: string[]) {
  const box = page.getByRole("textbox", { name: "New idea" });
  for (const words of ideas) {
    await box.fill(words);
    await box.press("Enter");
    await expect(card(page, words)).toBeVisible();
  }
}

/** Makes an idea from the selected one. */
async function addLinked(page: Page, words: string, on = "") {
  await board(page).locator('[aria-pressed="true"]').press("Shift+F10");
  await page.getByRole("menuitem", { name: "New linked idea…" }).click();
  await page.getByRole("textbox", { name: "New idea", exact: true }).last().fill(words);
  await label(page).fill(on);
  await label(page).press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // The focus comes a moment after the card.
  await expect(card(page, words)).toBeFocused();
}

async function middle(page: Page, words: string) {
  const box = await card(page, words).boundingBox();
  if (!box) throw new Error("Not on the page");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The ends of the only line are in the middle of the two cards, whichever comes first. */
async function expectJoined(page: Page, one: string, other: string) {
  const [a, b] = [await middle(page, one), await middle(page, other)];
  const box = await lines(page).locator("path").first().boundingBox();
  if (!box) throw new Error("No line");
  expect(Math.abs(box.x - Math.min(a.x, b.x))).toBeLessThan(3);
  expect(Math.abs(box.y - Math.min(a.y, b.y))).toBeLessThan(3);
  expect(Math.abs(box.width - Math.abs(a.x - b.x))).toBeLessThan(5);
  expect(Math.abs(box.height - Math.abs(a.y - b.y))).toBeLessThan(5);
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.3;
    });
    await page.clock.install();
    await page.setViewportSize({ width: 1700, height: 1100 });
    await knowsAutosave(page);
    await openBlank(page);
    await page.getByRole("tab", { name: "Ideas" }).click();
  });

  test("an idea made from a card is joined to it, in one step of Undo", async ({ page }) => {
    await add(page, "Godmother");
    await card(page, "Godmother").click();
    await page.clock.runFor(1000);
    await addLinked(page, "Slippers", "creates");
    await expect(card(page, "Slippers")).toHaveAttribute("aria-pressed", "true");
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Slippers, creates");
    await expect(board(page).getByText("creates", { exact: true })).toBeVisible();
    await expectJoined(page, "Godmother", "Slippers");
    await expectAccessible(page);

    // From the new one again, so that a whole chain can grow.
    await page.clock.runFor(1000);
    await addLinked(page, "Midnight");
    await expect(lines(page)).toHaveCount(2);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expect(lines(page)).toHaveCount(1);
    await expect(card(page, "Midnight")).toHaveCount(0);
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expect(lines(page)).toHaveCount(0);
    await expect(card(page, "Slippers")).toHaveCount(0);
    await chooseInMenu(page, "Redo");
    await expect(lines(page)).toHaveCount(1);
  });

  test("a line follows its cards, and is there after a refresh", async ({ page }) => {
    await add(page, "Godmother");
    await card(page, "Godmother").click();
    await addLinked(page, "Slippers", "creates");
    const from = await middle(page, "Slippers");
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.move(from.x + 210, from.y + 130, { steps: 5 });
    await expectJoined(page, "Godmother", "Slippers");
    await page.mouse.up();
    await expectJoined(page, "Godmother", "Slippers");
    await button(page, "Grid").click();
    await expectJoined(page, "Godmother", "Slippers");
    await button(page, "Free").click();

    await page.clock.runFor(5000);
    await page.reload();
    await page.getByRole("tab", { name: "Ideas" }).click();
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Slippers, creates");
    await expectJoined(page, "Godmother", "Slippers");
  });

  test("two cards are linked, and the link is changed and deleted without them", async ({
    page,
  }) => {
    await add(page, "Godmother", "Slippers", "Midnight");
    await button(page, "Tidy up").click();
    await card(page, "Godmother").click();
    await card(page, "Midnight").click({ modifiers: ["ControlOrMeta"] });
    await button(page, "Link 2 cards").click();
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Midnight");
    await expect(button(page, "Link 2 cards")).toHaveCount(0);

    // Apart, so that the line can be clicked.
    await card(page, "Midnight").focus();
    await page.getByRole("region", { name: "Board" }).press("Escape");
    for (let i = 0; i < 6; i++) await card(page, "Midnight").press("Shift+ArrowDown");
    // The card can still be on its way.
    await expect(async () => {
      const [a, b] = [await middle(page, "Godmother"), await middle(page, "Midnight")];
      await page.mouse.click((a.x + b.x) / 2, (a.y + b.y) / 2);
      const window = page.getByRole("dialog", { name: "Link", exact: true });
      await expect(window).toBeVisible({ timeout: 500 });
    }).toPass();
    await expect(label(page)).toBeFocused();
    await expectAccessible(page);
    await label(page).fill("ends the magic of");
    await label(page).press("Enter");
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Midnight, ends the magic of");

    await page.clock.runFor(1000);
    // The words on the line open it too.
    await board(page).getByText("ends the magic of", { exact: true }).click();
    await expect(label(page)).toHaveValue("ends the magic of");
    await button(page, "Delete link").click();
    await expect(lines(page)).toHaveCount(1);
    await button(page, "Sure?").click();
    await expect(lines(page)).toHaveCount(0);
    await expect(card(page, "Godmother")).toBeVisible();
    await expect(card(page, "Midnight")).toBeVisible();
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Midnight, ends the magic of");
  });

  test("the keyboard makes, changes and deletes a link", async ({ page }) => {
    await add(page, "Godmother", "Slippers");
    await button(page, "Tidy up").click();
    await card(page, "Godmother").focus();
    await page.keyboard.press("Shift+F10");
    await page.getByRole("menuitem", { name: "Link to…" }).press("Enter");
    const choice = page.getByRole("combobox", { name: "Link to" });
    await expect(choice).toBeFocused();
    await expectAccessible(page);
    // Nothing is linked before an idea is chosen.
    await button(page, "Link").press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await choice.selectOption("Slippers");
    await button(page, "Link").press("Enter");
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Slippers");
    await expect(card(page, "Godmother")).toBeFocused();

    await inspectIdea(page, card(page, "Godmother"));
    await expect(button(page, "Link to…")).toHaveCount(0);
    const link = links(page).getByRole("button", { name: "Slippers", exact: true });
    await link.focus();
    await link.press("Enter");
    await label(page).fill("lends");
    await label(page).press("Enter");
    await expect(links(page)).toHaveText([/^lendsSlippers/]);
    await expect(links(page).getByRole("button").first()).toBeFocused();
    await page.keyboard.press("Enter");
    await label(page).fill("nothing");
    await page.keyboard.press("Escape");
    await expect(links(page)).toHaveText([/^lendsSlippers/]);
    await page.keyboard.press("Enter");
    await button(page, "Delete link").press("Enter");
    await button(page, "Sure?").press("Enter");
    await expect(lines(page)).toHaveCount(0);
    await expect(button(page, "New linked idea…")).toBeFocused();
  });

  test("a resolved card takes its links along, and has them again when it is reopened after saving", async ({
    page,
  }) => {
    await add(page, "Godmother");
    await card(page, "Godmother").click();
    await addLinked(page, "Slippers", "creates");
    await inspectIdea(page, card(page, "Slippers"));
    await button(page, "Promote to scene").click();
    await expect(button(page, "Scene: Slippers")).toBeVisible();
    await page.clock.runFor(1000);
    await button(page, "Resolve").click();
    await expect(lines(page)).toHaveCount(0);
    await chooseInMenu(page, "Undo");
    await expect(lines(page)).toHaveCount(1);
    await chooseInMenu(page, "Redo");
    await expect(lines(page)).toHaveCount(0);
    await page.clock.runFor(1000);
    await page.reload();
    await page.getByRole("tab", { name: "Ideas" }).click();
    const resolved = page.getByRole("region", { name: "Resolved" });
    await expect(resolved.getByRole("listitem")).toHaveText(/^Slippers/);
    await resolved.getByRole("button", { name: "Reopen Slippers" }).click();
    // The focus comes a moment after the card.
    await expect(card(page, "Slippers")).toBeFocused();
    await inspectIdea(page, card(page, "Slippers"));
    await expect(links(page)).toHaveCount(1);
    await expect(button(page, "Scene: Slippers")).toBeVisible();
    await expect(lines(page)).toHaveCount(1);
    await page.getByRole("tab", { name: "Scenes" }).click();
    await expect(page.getByRole("tabpanel")).toContainText("Slippers");
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger links ideas, moves a card and opens the line", async ({ page }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.1;
    });
    await page.clock.install();
    await knowsAutosave(page);
    await openBlank(page);
    await page.getByRole("tab", { name: "Ideas" }).tap();
    await add(page, "Godmother");
    await card(page, "Godmother").tap();
    await addLinked(page, "Slippers");
    await expect(lines(page)).toHaveCount(1);
    await expectAccessible(page);
    await card(page, "Slippers").scrollIntoViewIfNeeded();
    const { x, y } = await middle(page, "Slippers");
    await swipe(page, [x, y], [x + 60, y + 40]);
    await expectJoined(page, "Godmother", "Slippers");
    const [a, b] = [await middle(page, "Godmother"), await middle(page, "Slippers")];
    await page.touchscreen.tap((a.x + b.x) / 2, (a.y + b.y) / 2);
    await label(page).fill("creates");
    await button(page, "Save").tap();
    await expect(lines(page)).toHaveAccessibleName("Link: Godmother – Slippers, creates");
  });
});
