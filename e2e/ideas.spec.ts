import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseNextType, chooseType, typeOf } from "./tagType.ts";
import { knowsAutosave, openBlank, chooseInMenu } from "./open.ts";
import { expectAccessible } from "./accessible.ts";
import { inspectIdea } from "./inspector.ts";

const card = (page: Page, words: string) => board(page).getByRole("button", { name: words });
const board = (page: Page) => page.getByRole("region", { name: "Board" });
const resolved = (page: Page) => page.getByRole("region", { name: "Resolved" });
const details = (page: Page) => page.getByRole("region", { name: "Selected ideas" });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function add(page: Page, ...ideas: string[]) {
  const box = page.getByRole("textbox", { name: "New idea" });
  for (const words of ideas) {
    await box.fill(words);
    await box.press("Enter");
    await expect(card(page, words)).toBeVisible();
  }
}

/** New cards can cover each other. These lie apart. */
async function addApart(page: Page, ...ideas: string[]) {
  await add(page, ...ideas);
  await button(page, "Tidy up").click();
}

/** Where a card is in the board's part of the page. */
async function at(page: Page, words: string) {
  const [place, frame] = [await card(page, words).boundingBox(), await board(page).boundingBox()];
  if (!place || !frame) throw new Error("Not on the page");
  // The board has a border.
  return { x: Math.round(place.x - frame.x - 1), y: Math.round(place.y - frame.y - 1) };
}

async function dragTo(page: Page, from: Locator, x: number, y: number) {
  const box = await from.boundingBox();
  if (!box) throw new Error("Not on the page");
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  // A drag starts after a few pixels, and the card follows from there.
  await page.mouse.move(box.x + 25, box.y + 25);
  await page.mouse.move(x + 25, y + 25, { steps: 8 });
}

async function drag(page: Page, words: string, x: number, y: number) {
  const frame = await board(page).boundingBox();
  if (!frame) throw new Error("Not on the page");
  await dragTo(page, card(page, words), frame.x + 1 + x, frame.y + 1 + y);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  // New cards land near the bottom right, so that none is in the way of what a test drags.
  await page.addInitScript(() => {
    Math.random = () => 0.9;
  });
  await page.clock.install();
  await page.setViewportSize({ width: 1700, height: 1100 });
  await knowsAutosave(page);
  await openBlank(page);
  await page.getByRole("tab", { name: "Ideas" }).click();
});

test("an idea lands where it can be seen, and the box keeps the focus", async ({ page }) => {
  await expect(page.getByText("No ideas yet. Type one above.")).toBeVisible();
  await expectAccessible(page);
  const box = page.getByRole("textbox", { name: "New idea" });
  await box.fill("   ");
  await box.press("Enter");
  await expect(page.getByText("No ideas yet. Type one above.")).toBeVisible();
  await chooseNextType(page, "Character");
  await add(page, "The fairy godmother");
  await expect(box).toBeFocused();
  await expect(box).toHaveValue("");
  await expect(card(page, "The fairy godmother, Character")).toBeVisible();
  const { x, y } = await at(page, "The fairy godmother");
  const frame = await board(page).boundingBox();
  expect(x).toBeGreaterThanOrEqual(20);
  expect(y).toBeGreaterThanOrEqual(20);
  expect(x + 132).toBeLessThanOrEqual(frame!.width - 20);
  expect(y + 84).toBeLessThanOrEqual(frame!.height - 20);
  await expectAccessible(page);
});

test("a card stays where it is dropped, on the board, also after a refresh", async ({ page }) => {
  await add(page, "Fog");
  await drag(page, "Fog", 300, 200);
  expect(await at(page, "Fog")).toEqual({ x: 300, y: 200 });
  await page.clock.runFor(1000);
  await drag(page, "Fog", -60, 100);
  expect(await at(page, "Fog")).toEqual({ x: 0, y: 100 });
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  expect(await at(page, "Fog")).toEqual({ x: 300, y: 200 });
  await page.clock.runFor(1000);
  await page.reload();
  await page.getByRole("tab", { name: "Ideas" }).click();
  await expect(card(page, "Fog")).toBeVisible();
  expect(await at(page, "Fog")).toEqual({ x: 300, y: 200 });

  await page.getByRole("checkbox", { name: "Snap while dragging" }).check();
  await drag(page, "Fog", 200, 130);
  expect(await at(page, "Fog")).toEqual({ x: 160, y: 112 });
});

test("cards that are selected move together, by dragging and with the keys", async ({ page }) => {
  await addApart(page, "Fog", "Rain");
  await drag(page, "Fog", 100, 100);
  await drag(page, "Rain", 400, 300);
  await card(page, "Fog").click();
  await card(page, "Rain").click({ modifiers: ["Shift"] });
  await expect(details(page).getByRole("listitem")).toHaveText(["Fog", "Rain"]);
  await drag(page, "Rain", 420, 310);
  expect(await at(page, "Fog")).toEqual({ x: 120, y: 110 });
  await card(page, "Fog").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowUp");
  expect(await at(page, "Fog")).toEqual({ x: 130, y: 60 });
  expect(await at(page, "Rain")).toEqual({ x: 430, y: 260 });

  await page.keyboard.press("Space");
  await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "false");
  await expect(card(page, "Rain")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "true");
  await expect(card(page, "Rain")).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Escape");
  await expect(details(page)).toContainText("Click or tap a card to select it.");
  await card(page, "Fog").click();
  await board(page).click({ position: { x: 700, y: 500 } });
  await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "false");
});

test("the board moves and zooms, and the small map goes to a place", async ({ page }) => {
  await add(page, "Fog");
  await drag(page, "Fog", 300, 200);
  await board(page).hover({ position: { x: 700, y: 500 } });
  await page.mouse.wheel(120, 0);
  await expect.poll(async () => (await at(page, "Fog")).x).toBe(180);
  // Dragging an empty place moves the board, and it stops at its edge.
  const frame = (await board(page).boundingBox())!;
  await page.mouse.move(frame.x + 600, frame.y + 500);
  await page.mouse.down();
  await page.mouse.move(frame.x + 900, frame.y + 500, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await at(page, "Fog")).x).toBe(300);

  await button(page, "Zoom in").click();
  await expect
    .poll(async () => (await card(page, "Fog").boundingBox())!.width)
    .toBeGreaterThan(140);
  await button(page, "Zoom out").click();
  await button(page, "Zoom out").click();
  await expect.poll(async () => (await card(page, "Fog").boundingBox())!.width).toBeLessThan(130);
  await button(page, "Show all cards").click();

  await page.reload();
  await page.getByRole("tab", { name: "Ideas" }).click();
  const map = page.getByRole("img", { name: "Small map of the board" });
  await map.click({ position: { x: 125, y: 45 } });
  await expect.poll(async () => (await at(page, "Fog")).x).toBeLessThan(0);
  await expectAccessible(page);
});

test("scrolling down over the board scrolls the page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await board(page).hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("an idea that is added to a long grid comes into sight, and Redo moves nothing", async ({
  page,
}) => {
  await add(page, ...Array.from("ABCDEFGHIJKLMNOPQRST", (letter) => `Card ${letter}`));
  await button(page, "Grid").click();
  await page.getByRole("combobox", { name: "Columns" }).selectOption("2");
  const frame = (await board(page).boundingBox())!;
  const isInSight = async (words: string) => {
    const place = await card(page, words).boundingBox();
    return place!.y >= frame.y && place!.y + place!.height <= frame.y + frame.height;
  };
  expect(await isInSight("Card A")).toBe(true);
  expect(await isInSight("Card T")).toBe(false);
  await add(page, "Last");
  await expect.poll(() => isInSight("Last")).toBe(true);
  const before = await at(page, "Card T");
  await chooseInMenu(page, "Undo");
  await expect(card(page, "Last")).toHaveCount(0);
  await chooseInMenu(page, "Redo");
  await expect(card(page, "Last")).toBeVisible();
  expect(await at(page, "Card T")).toEqual(before);
});

test("the grid has an order, which dragging and the keys change", async ({ page }) => {
  await addApart(page, "One", "Two", "Three", "Four", "Five");
  await drag(page, "One", 500, 300);
  await button(page, "Grid").click();
  await page.getByRole("combobox", { name: "Columns" }).selectOption("3");
  expect(await at(page, "Four")).toEqual({ x: 14, y: 112 });

  const frame = (await board(page).boundingBox())!;
  await dragTo(page, card(page, "One"), frame.x + 306, frame.y + 14);
  // The others make room while it is held.
  await expect.poll(() => at(page, "Two")).toEqual({ x: 14, y: 14 });
  await page.mouse.up();
  const order = async () => {
    const places = await Promise.all(
      ["One", "Two", "Three", "Four", "Five"].map(async (words) => ({
        words,
        ...(await at(page, words)),
      })),
    );
    return places.sort((a, b) => a.y - b.y || a.x - b.x).map(({ words }) => words);
  };
  expect(await order()).toEqual(["Two", "Three", "One", "Four", "Five"]);
  await card(page, "One").focus();
  await page.keyboard.press("ArrowLeft");
  expect(await order()).toEqual(["Two", "One", "Three", "Four", "Five"]);
  await page.keyboard.press("ArrowDown");
  expect(await order()).toEqual(["Two", "Three", "Four", "Five", "One"]);
  await expect(card(page, "One")).toBeFocused();
  await expectAccessible(page);
  // The places in Free are as they were.
  await button(page, "Free").click();
  expect(await at(page, "One")).toEqual({ x: 500, y: 300 });
});

test("tidying and shuffling are one step of undo each", async ({ page }) => {
  await addApart(page, "Fog", "Rain");
  await drag(page, "Fog", 200, 130);
  await drag(page, "Rain", 210, 140);
  await page.clock.runFor(1000);
  await button(page, "Tidy up").click();
  expect(await at(page, "Fog")).toEqual({ x: 160, y: 112 });
  expect(await at(page, "Rain")).toEqual({ x: 160, y: 210 });
  await page.clock.runFor(1000);
  await button(page, "Shuffle").click();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  expect(await at(page, "Fog")).toEqual({ x: 160, y: 112 });
  await chooseInMenu(page, "Undo");
  expect(await at(page, "Fog")).toEqual({ x: 200, y: 130 });
  expect(await at(page, "Rain")).toEqual({ x: 210, y: 140 });
});

test("an idea can be resolved by dragging or with a button, and comes back to its place", async ({
  page,
}) => {
  await add(page, "Fog");
  await drag(page, "Fog", 300, 200);
  const target = (await resolved(page).boundingBox())!;
  await dragTo(page, card(page, "Fog"), target.x + 40, target.y + 10);
  await expect(resolved(page)).toHaveAttribute("data-target", "true");
  await page.mouse.up();
  await expect(card(page, "Fog")).toHaveCount(0);
  await expect(resolved(page)).toHaveAttribute("data-target", "false");
  await resolved(page).getByRole("button", { name: "Reopen Fog" }).click();
  expect(await at(page, "Fog")).toEqual({ x: 300, y: 200 });
  // The focus comes a moment after the card.
  await expect(card(page, "Fog")).toBeFocused();
  await inspectIdea(page, card(page, "Fog"));
  await button(page, "Resolve").press("Enter");
  await expect(resolved(page).getByRole("button", { name: "Reopen Fog" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "New idea" })).toBeFocused();
  await expectAccessible(page);
});

test("merging resolves the originals, and one undo brings them back", async ({ page }) => {
  await addApart(page, "Fog", "Rain", "Wind");
  await page.clock.runFor(1000);
  await card(page, "Wind").click();
  await card(page, "Fog").click({ modifiers: ["ControlOrMeta"] });
  await card(page, "Rain").click({ modifiers: ["ControlOrMeta"] });
  await button(page, "Merge 3 cards").click();
  await expect(
    page.getByText("3 ideas merged. The first ones are under Resolved, and Undo brings them back."),
  ).toBeVisible();
  await expect(details(page).getByRole("button", { name: "Idea Inspector" })).toBeVisible();
  await expect(card(page, "Wind Fog Rain")).toHaveAttribute("aria-pressed", "true");
  await expect(resolved(page).getByRole("listitem")).toHaveText([/Fog.*Merged/, /Rain/, /Wind/]);
  await expectAccessible(page);
  await page.clock.runFor(1000);
  await resolved(page).getByRole("button", { name: "Reopen Rain" }).click();
  await expect(card(page, "Rain, Event").first()).toBeVisible();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Undo");
  await expect(resolved(page).getByRole("listitem")).toHaveCount(0);
  await expect(board(page).locator(".react-flow__node")).toHaveCount(3);
});

test("the words and the type of an idea can be changed, and an idea deleted", async ({ page }) => {
  await addApart(page, "Fog", "Rain");
  const fog = await inspectIdea(page, card(page, "Fog"));
  await page.getByRole("textbox", { name: "Words" }).fill("Thick fog");
  await expect(card(page, "Thick fog")).toBeVisible();
  // Another card is selected, and the Inspector stays with its own.
  await card(page, "Rain").click();
  await expect(card(page, "Rain")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("textbox", { name: "Words" })).toHaveText("Thick fog");
  await fog.getByRole("button", { name: "Close Idea Inspector" }).click();
  await expect(card(page, "Thick fog")).toBeFocused();
  const rain = await inspectIdea(page, card(page, "Rain"));
  await chooseType(page, "Theme", rain);
  await expect(card(page, "Rain, Theme")).toBeVisible();
  await page.getByRole("textbox", { name: "Words" }).fill(" ");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("alert")).toHaveText("An idea needs words.");
  await page.clock.runFor(1000);
  await button(page, "Delete").click();
  await button(page, "Sure?").click();
  await expect(card(page, "Rain")).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await expect(card(page, "Rain, Theme")).toBeVisible();
});

test("two ideas can be paired, and a burst lasts five minutes", async ({ page }) => {
  await add(page, "Fog");
  await button(page, "Pair").click();
  await expect(page.getByText("Add at least two ideas to pair.")).toBeVisible();
  await add(page, "Rain");
  await button(page, "Pair").click();
  await expect(page.getByText(/^(Fog \+ Rain|Rain \+ Fog) — what connects them\?$/)).toBeVisible();

  await button(page, "5-min burst").click();
  await expect(page.getByRole("textbox", { name: "New idea" })).toBeFocused();
  await page.clock.runFor(80_000);
  await expect(page.getByText("1:20 elapsed, 3:40 left")).toBeVisible();
  await expectAccessible(page);
  await page.clock.runFor(220_000);
  await expect(page.getByText("Time’s up")).toBeVisible();
  await button(page, "Close").click();
  await button(page, "5-min burst").click();
  await button(page, "Stop").click();
  await expect(button(page, "5-min burst")).toBeVisible();
});

test("the type of the next idea is chosen with the keys, from those of tags without Utility", async ({
  page,
}) => {
  // Not all of the list fits, so it has to scroll to the one that is chosen.
  await page.setViewportSize({ width: 1300, height: 700 });
  const box = page.getByRole("textbox", { name: "New idea" });
  await box.focus();
  await page.keyboard.press("Tab");
  const next = page.getByRole("button", { name: "Event Type of the next idea" });
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  const options = page.getByRole("listbox", { name: "Type of the next idea" }).getByRole("option");
  await expect(options).toHaveCount(12);
  await expect(page.getByRole("option", { name: "Utility" })).toHaveCount(0);
  await expect(page.getByRole("option", { name: "Event" })).toBeFocused();
  await expect(page.getByRole("option", { name: "Event" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("option", { name: "MacGuffin" })).toHaveAccessibleDescription(/./);
  // What a type means is its description, which this rule takes for a part of its name.
  await expectAccessible(page, [
    ...["landmark-one-main", "page-has-heading-one", "region", "label-content-name-mismatch"],
  ]);
  await page.keyboard.type("mac");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "MacGuffin Type of the next idea" })).toBeFocused();
  await add(page, "The falcon");
  await expect(card(page, "The falcon, MacGuffin")).toBeVisible();
  await page.getByRole("button", { name: "MacGuffin Type of the next idea" }).click();
  await page.getByRole("option", { name: "Event" }).click();
  await page.getByRole("button", { name: "Event Type of the next idea" }).click();
  await expect(page.getByRole("option", { name: "Event" })).toBeInViewport({ ratio: 1 });
  await page.getByRole("option", { name: "MacGuffin" }).click();
  // It stays for the one after that.
  await add(page, "The suitcase");
  await expect(card(page, "The suitcase, MacGuffin")).toBeVisible();

  await page.clock.runFor(1000);
  const open = await inspectIdea(page, card(page, "The falcon"));
  await chooseType(page, "Thing", open);
  await expect(card(page, "The falcon, Thing")).toBeVisible();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(card(page, "The falcon, MacGuffin")).toBeVisible();
  await expect(typeOf(open)).toHaveAccessibleName("MacGuffin Type");
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true });

  test("the type of the next idea is chosen by touch in a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.getByRole("button", { name: "Event Type of the next idea" }).tap();
    const option = page.getByRole("option", { name: "Emotion" });
    await option.scrollIntoViewIfNeeded();
    const { x, width } = (await option.boundingBox())!;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
    await option.tap();
    await expect(page.getByRole("button", { name: "Emotion Type of the next idea" })).toBeVisible();
    await add(page, "Dread");
    await expect(card(page, "Dread, Emotion")).toBeVisible();
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });

  test("ideas can be selected, merged and resolved by touch", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await add(page, "Fog", "Rain");
    await button(page, "Tidy up").tap();
    await button(page, "Show all cards").tap();
    await page.getByRole("checkbox", { name: "Select several" }).check();
    await card(page, "Fog").tap();
    await card(page, "Rain").tap();
    await button(page, "Merge 2 cards").tap();
    await expect(card(page, "Fog Rain")).toHaveAttribute("aria-pressed", "true");
    await button(page, "Idea Inspector").tap();
    const words = page.getByRole("textbox", { name: "Words" });
    await expect(words.locator("p")).toHaveText(["Fog", "Rain"]);
    await expectAccessible(page);
    await button(page, "Resolve").tap();
    await expect(resolved(page).getByRole("button")).toHaveCount(3);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });

  test("a finger drags a card", async ({ page }) => {
    await add(page, "Fog");
    await button(page, "Tidy up").tap();
    const start = await at(page, "Fog");
    const box = (await card(page, "Fog").boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const point = (by: number) => [{ x: box.x + 20 + by, y: box.y + 20 + by }];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(0) });
    // The browser itself leaves out the first 15 pixels.
    for (const by of [20, 40, 60]) {
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(by) });
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(() => at(page, "Fog")).toEqual({ x: start.x + 40, y: start.y + 40 });
  });
});
