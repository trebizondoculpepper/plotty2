import { expect, test, type Page } from "@playwright/test";
import { fromLines } from "../src/model/richText.ts";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const ITEM = "Link existing idea…";
const dialog = (page: Page) => page.getByRole("dialog");
const find = (page: Page) => dialog(page).getByRole("textbox", { name: "Find an idea" });
const ideas = (page: Page) => dialog(page).getByRole("radio");
const idea = (page: Page, name: string | RegExp) => dialog(page).getByRole("radio", { name });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const row = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const cards = (page: Page) =>
  page.getByRole("region", { name: "Board" }).getByRole("button", { name: /slippers/ });

function withIdeas(): Story {
  const card = (id: string, text: string, more: Partial<Idea> = {}): Idea => ({
    ...{
      id,
      text: fromLines(text),
      type: "event",
      x: 0,
      y: 0,
      where: "board",
      reason: "",
      color: null,
    },
    ...{ drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
    ...more,
  });
  return {
    ...example(),
    ideas: [
      card("i1", "Midnight"),
      card("i2", "Glass slippers\nOne is lost on the stairs.", { x: 300 }),
      card("i3", "Pumpkin", { where: "retired" }),
      card("i4", "Coach", { x: 600 }),
    ],
  };
}

test("one card is linked to two chapters and a scene, and stays one", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, withIdeas());
  await row(page, "Snow").click({ position: { x: 4, y: 26 } });
  await row(page, "Snow").focus();
  await page.keyboard.press("Shift+F10");
  await page.keyboard.type("Link");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveAccessibleName("Link an idea to “Snow”");
  await expect(find(page)).toBeFocused();
  // A resolved one isn't there.
  await expect(ideas(page)).toHaveCount(3);
  await expectAccessible(page);

  // Its notes are looked at too, and without a choice nothing is linked.
  await page.keyboard.type("stairs");
  await expect(ideas(page)).toHaveCount(1);
  await expect(dialog(page).getByText("1 idea", { exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(idea(page, /slippers/)).toBeFocused();
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expectSaid(page, "Idea “Glass slippers…” linked to “Snow”.");
  await expect(row(page, "Snow")).toBeFocused();
  await page.clock.runFor(1000);

  for (const chapter of ["Arrival", "Storm"]) {
    await chooseForChapter(page, chapter, ITEM);
    await idea(page, /slippers/).check();
    await button(page, "Link").click();
    await expectSaid(page, `Idea “Glass slippers…” linked to “${chapter}”.`);
    await expect(button(page, `Menu of ${chapter}`)).toBeFocused();
    await page.clock.runFor(1000);
  }
  // Undo ends the last link only, and Redo brings it back.
  await page.keyboard.press("ControlOrMeta+z");
  await chooseForChapter(page, "Storm", ITEM);
  await expect(idea(page, /slippers/)).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ControlOrMeta+Shift+z");

  await view(page, "Ideas");
  await expect(cards(page)).toHaveCount(1);
  await cards(page).dblclick();
  await page.getByRole("textbox", { name: "Words" }).fill("Fur slippers");
  await page.clock.runFor(1000);
  await expectAutosaved(page);
  await page.reload();
  await view(page, "Scenes");
  for (const chapter of ["Arrival", "Storm"]) {
    await chooseForChapter(page, chapter, ITEM);
    await expect(idea(page, "Fur slippers · Linked already")).toBeDisabled();
    await expect(idea(page, "Midnight")).toBeEnabled();
    await page.keyboard.press("Escape");
  }
  await row(page, "Snow").click({ button: "right" });
  await page.getByRole("menuitem", { name: ITEM }).click();
  await expect(idea(page, "Fur slippers · Linked already")).toBeDisabled();
  await expectAccessible(page);
});

test("an idea that the words leave out isn’t linked, and cancelling changes nothing", async ({
  page,
}) => {
  await openScenes(page, withIdeas());
  await chooseForChapter(page, "Storm", ITEM);
  await idea(page, "Midnight").check();
  await find(page).fill("coach");
  await button(page, "Link").click();
  await expect(dialog(page)).toBeVisible();
  await expect(idea(page, "Coach")).not.toBeChecked();
  await find(page).fill("nothing like it");
  await expect(dialog(page).getByText("No ideas match.")).toBeVisible();
  await button(page, "Link").click();
  await expect(dialog(page)).toBeVisible();
  await button(page, "Cancel").click();
  await expect(button(page, "Menu of Storm")).toBeFocused();
  await expectCan(page, "Undo", false);
});

test("ideas that begin alike can be told apart", async ({ page }) => {
  const [first] = withIdeas().ideas;
  const ideas = ["Fog\nAt the harbour", "Fog\nIn the forest"].map((text, i) => ({
    ...first,
    ...{ id: `f${i}`, text: fromLines(text) },
  }));
  await openScenes(page, { ...example(), ideas });
  await chooseForChapter(page, "Storm", ITEM);
  await dialog(page).getByRole("radio", { name: "Fog… In the forest", exact: true }).check();
  await button(page, "Link").click();
  await expectSaid(page, "Idea “Fog… In the forest” linked to “Storm”.");
});

test("without ideas it says so", async ({ page }) => {
  await openScenes(page);
  await chooseForChapter(page, "Storm", ITEM);
  await expect(dialog(page).getByText("No ideas on the board yet.")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true });

  test("the window fits, and taps are enough", async ({ page }) => {
    await openScenes(page, withIdeas());
    await button(page, "Menu of Arrival").tap();
    await page.getByRole("menuitem", { name: ITEM }).tap();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await idea(page, "Midnight").tap();
    await button(page, "Link").tap();
    await expectSaid(page, "Idea “Midnight” linked to “Arrival”.");
  });
});
