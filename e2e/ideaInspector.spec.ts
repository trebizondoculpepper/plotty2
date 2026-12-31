import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { inspectIdea, inspectorNamed, inspectorTab, keepAcross } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { drag, example, openScenes } from "./scenes.ts";

const card = (page: Page, words: string) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name: words });
const inspector = (page: Page) => page.getByRole("region", { name: /^Idea Inspector/ });
const words = (page: Page) => page.getByRole("textbox", { name: "Words" });

/** Fog and Rain, which are linked, and Wind. */
function story(): Story {
  const idea = (id: string, text: string, x: number): Idea => ({
    ...{ id, text, type: "event", x, y: 14, where: "board", reason: "", color: null },
    ...{ drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
  });
  return {
    ...example(),
    ideas: [idea("ifog", "Fog", 14), idea("irain", "Rain", 180), idea("iwind", "Wind", 346)],
    links: [{ between: ["ifog", "irain"], label: "brings" }],
  };
}

async function open(page: Page) {
  await page.clock.install();
  await openScenes(page, story());
  await page.getByRole("tab", { name: "Ideas" }).press("Enter");
  await expect(card(page, "Fog")).toBeVisible();
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 1000 });
    await open(page);
  });

  test("a click selects, and four ways open the same Inspector", async ({ page }) => {
    await card(page, "Fog").click();
    await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "true");
    await expect(inspector(page)).toHaveCount(0);
    await expectAccessible(page);

    const ways: readonly (() => Promise<void>)[] = [
      () => card(page, "Fog").dblclick(),
      () => card(page, "Fog").press("Enter"),
      async () => {
        await card(page, "Fog").click({ button: "right" });
        await page.getByRole("menuitem", { name: "Idea Inspector" }).click();
      },
    ];
    for (const way of ways) {
      await way();
      await expect(inspector(page)).toHaveAccessibleName("Idea Inspector: Fog");
      await expect(words(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(inspector(page)).toHaveCount(0);
      await expect(card(page, "Fog")).toBeFocused();
      await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "true");
    }
    await button(page, "Idea Inspector").click();
    await expect(words(page)).toBeFocused();
    await expectAccessible(page);
    await button(page, "Close Idea Inspector").click();
    await expect(button(page, "Idea Inspector")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "false");

    // With the keys for several, a double click only selects.
    await card(page, "Rain").dblclick({ modifiers: ["Shift"] });
    await expect(inspector(page)).toHaveCount(0);
  });

  test("the board and the other views go on beside it, and what was typed stays", async ({
    page,
  }) => {
    await inspectIdea(page, card(page, "Fog"));
    await words(page).fill("Fog bank");
    await expect(card(page, "Fog bank")).toBeVisible();
    await page.clock.runFor(1000);
    // Dragging leaves the focus in the field.
    const box = await card(page, "Wind").boundingBox();
    if (!box) throw new Error("Not on the page");
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 40, box.y + 60);
    await page.mouse.move(box.x + 40, box.y + 220, { steps: 5 });
    await page.mouse.up();
    await expect(card(page, "Wind")).toHaveAttribute("aria-pressed", "true");
    await expect(words(page)).toHaveValue("Fog bank");
    await page.clock.runFor(1000);

    await inspectIdea(page, card(page, "Rain"));
    await keepAcross(inspectorNamed(page, "Idea Inspector: Rain"));
    await expect(inspectorTab(page, "right", "Fog bank")).toHaveAttribute("aria-selected", "false");
    await expectAccessible(page);
    await page.getByRole("tab", { name: "Scenes", exact: true }).click();
    await words(page).fill("Hail");
    await page.clock.runFor(1000);
    await page.getByRole("tab", { name: "Ideas" }).click();
    await expect(card(page, "Hail")).toBeVisible();
    await chooseInMenu(page, "Undo");
    await expect(words(page)).toHaveValue("Rain");
    await chooseInMenu(page, "Undo");
    await inspectorTab(page, "right", "Fog bank").click();
    await expect(words(page)).toHaveValue("Fog bank");
    await chooseInMenu(page, "Undo");
    await expect(words(page)).toHaveValue("Fog");
  });

  test("an idea isn’t left without words", async ({ page }) => {
    await inspectIdea(page, card(page, "Fog"));
    await words(page).fill(" ");
    await expect(card(page, "Fog")).toBeVisible();
    await words(page).pressSequentially("Haze");
    await expect(card(page, "Haze")).toBeVisible();
    await words(page).fill("");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("alert")).toHaveText("An idea needs words.");
    await expect(words(page)).not.toHaveValue("");
    await expect(words(page)).toHaveAttribute("aria-invalid", "true");
    await expectAccessible(page);
  });

  test("from another view it leads to a linked card, and shows that idea", async ({ page }) => {
    await inspectIdea(page, card(page, "Fog"));
    await keepAcross(inspectorNamed(page, "Idea Inspector: Fog"));
    await page.getByRole("tab", { name: "Scenes", exact: true }).press("Enter");
    await button(page, "Go to Rain").press("Enter");
    await expect(card(page, "Rain")).toBeFocused();
    await expect(card(page, "Rain")).toHaveAttribute("aria-pressed", "true");
    await expect(inspector(page)).toHaveAccessibleName("Idea Inspector: Rain");
    await button(page, "Close Idea Inspector").press("Enter");
    await expect(card(page, "Rain")).toBeFocused();
  });

  test("a new linked idea gets the type of the next one, and the author stays", async ({
    page,
  }) => {
    const next = page.getByRole("group", { name: "Type of the next idea" });
    await next.getByRole("radio", { name: "Place" }).check();
    await inspectIdea(page, card(page, "Wind"));
    await button(page, "New linked idea…").press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "New idea" }).fill("The pier");
    await page.keyboard.press("Enter");
    await expectSaid(page, "Linked idea added: The pier");
    await expect(button(page, "New linked idea…")).toBeFocused();
    await expect(card(page, "The pier, Place")).toBeVisible();
    await expect(button(page, "Go to The pier")).toBeVisible();
  });

  test("it closes with the idea that is resolved on the board, and only that one", async ({
    page,
  }) => {
    await inspectIdea(page, card(page, "Fog"));
    await inspectIdea(page, card(page, "Rain"));
    await card(page, "Rain").click({ button: "right" });
    await page.getByRole("menuitem", { name: "Resolve" }).click();
    await expect(inspector(page)).toHaveAccessibleName("Idea Inspector: Fog");
    await expect(page.getByRole("textbox", { name: "New idea" })).toBeFocused();
  });

  test("resolved from its Inspector, the focus goes to the box for the next idea", async ({
    page,
  }) => {
    await card(page, "Fog").click();
    await button(page, "Idea Inspector").click();
    // The same button is about another idea now.
    await card(page, "Rain").click();
    await inspector(page).getByRole("button", { name: "Resolve" }).click();
    await expect(inspector(page)).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "New idea" })).toBeFocused();
  });
});

test("Return opens the card with the focus while several can be selected", async ({ page }) => {
  await open(page);
  await page.getByRole("checkbox", { name: "Select several" }).check();
  await card(page, "Fog").click();
  await card(page, "Rain").click();
  await expect(card(page, "Fog")).toHaveAttribute("aria-pressed", "true");
  await card(page, "Fog").press("Enter");
  await expect(card(page, "Rain")).toHaveAttribute("aria-pressed", "false");
  await card(page, "Fog").press("Enter");
  await expect(inspector(page)).toHaveAccessibleName("Idea Inspector: Fog");
});

test("what the filter hides is said, whatever is selected, and the focus isn’t lost", async ({
  page,
}) => {
  await page.setViewportSize({ width: 2000, height: 1000 });
  await open(page);
  await inspectIdea(page, card(page, "Fog"));
  await card(page, "Rain").click();
  await page.getByRole("combobox", { name: "Show" }).selectOption({ label: "Unused (3)" });
  const hidden = page.getByRole("region", { name: "Selected ideas" }).getByRole("status");
  await expect(hidden).toHaveText("");
  await button(page, "Promote to scene").click();
  await expect(card(page, "Fog")).toHaveCount(0);
  await expect(hidden).toHaveText("The filter hides it now.");

  const place = page.getByRole("region", { name: "Turn into scenes" }).getByText(/^\+ New/);
  await card(page, "Rain").focus();
  await drag(page, card(page, "Rain"), place);
  await expect(card(page, "Rain")).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "New idea" })).toBeFocused();
});

test("a linked idea that is made in the Inspector is shown, whatever the filter", async ({
  page,
}) => {
  await open(page);
  await inspectIdea(page, card(page, "Fog"));
  await button(page, "Promote to scene").click();
  const show = page.getByRole("combobox", { name: "Show" });
  await show.selectOption({ label: "Used (1)" });
  await expect(card(page, "Rain")).toHaveCount(0);
  await inspector(page).getByRole("button", { name: "New linked idea…" }).click();
  await page.keyboard.type("Lantern");
  await page.keyboard.press("Enter");
  await expect(card(page, "Lantern")).toBeVisible();
  await expect(show).toHaveValue("all");
  await expect(inspector(page)).toHaveAccessibleName("Idea Inspector: Fog");
});

test("Undo and Redo leave the filter as the author set it", async ({ page }) => {
  await open(page);
  const words = page.getByRole("textbox", { name: "New idea" });
  await words.fill("Lantern");
  await words.press("Enter");
  await expect(card(page, "Lantern")).toBeVisible();
  const show = page.getByRole("combobox", { name: "Show" });
  await show.selectOption("used");
  await expect(card(page, "Lantern")).toHaveCount(0);
  for (const name of ["Undo", "Redo"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await chooseInMenu(page, name);
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(show).toHaveValue("used");
  }
  await expect(card(page, "Lantern")).toHaveCount(0);
});

test("Undo that takes the Inspector away leaves the focus on the page", async ({ page }) => {
  await open(page);
  const words = page.getByRole("textbox", { name: "New idea" });
  await words.fill("Lantern");
  await words.press("Enter");
  await inspectIdea(page, card(page, "Lantern"));
  await inspector(page).getByRole("button", { name: "Promote to scene" }).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(inspector(page)).toHaveCount(0);
  await expect(words).toBeFocused();
});

test("a linked idea that is made in the Inspector comes into sight", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 700 });
  await open(page);
  // Far down on the board, and that part of it isn’t shown.
  await card(page, "Wind").focus();
  await page.keyboard.press("Shift+ArrowDown");
  for (let i = 0; i < 12; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one step after another
    await page.keyboard.press("Shift+ArrowDown");
  }
  await inspectIdea(page, card(page, "Wind"));
  await inspector(page).getByRole("button", { name: "New linked idea…" }).click();
  await page.keyboard.type("Lantern");
  await page.keyboard.press("Enter");
  const board = await page.getByRole("region", { name: "Board" }).boundingBox();
  await expect
    .poll(async () => {
      const place = await card(page, "Lantern").boundingBox();
      if (!board || !place) return false;
      return place.y >= board.y && place.y + place.height <= board.y + board.height;
    })
    .toBe(true);
});

test("the places to drop a card stay where they are while it is dragged", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await open(page);
  await page.getByRole("checkbox", { name: "Select several" }).check();
  await card(page, "Fog").click();
  await card(page, "Rain").click();
  await page.getByRole("checkbox", { name: "Select several" }).uncheck();
  const places = page.getByRole("region", { name: "Turn into scenes" });
  const before = await places.boundingBox();
  await card(page, "Wind").hover();
  await page.mouse.down();
  await page.mouse.move(420, 600);
  await page.mouse.move(430, 640);
  await expect(card(page, "Wind")).toHaveAttribute("aria-pressed", "true");
  expect(await places.boundingBox()).toEqual(before);
  await page.mouse.up();
});

test("in the dock at the bottom it closes when it leads to a card", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 1000 });
  await open(page);
  await inspectIdea(page, card(page, "Fog"));
  await expectAccessible(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await button(page, "Go to Rain").press("Enter");
  await expect(inspector(page)).toHaveCount(0);
  await expect(card(page, "Rain")).toBeFocused();
  await expect(inspectorNamed(page, /Inspector/)).toHaveCount(0);
});
