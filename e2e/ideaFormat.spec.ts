import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { inspectIdea } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import type { Story } from "../src/model/story.ts";
import { example, openScenes } from "./scenes.ts";

const PRECIS = '<p><mark data-n="i1">It snows</mark> on the mill.</p>';

/** A story with an idea that is a note on a passage of Ash. */
function noted(text: string): Story {
  const story = example();
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "sash" ? { ...scene, precis: PRECIS } : scene,
    ),
    ideas: [
      {
        id: "i1",
        text,
        type: "event",
        x: 14,
        y: 14,
        where: "board",
        reason: "",
        tags: [],
        became: [],
        belongsTo: [],
        color: null,
        drawing: "",
        passages: [{ id: "i1", scene: "sash", words: "It snows" }],
      },
    ],
  };
}

const card = (page: Page) => page.getByRole("button", { name: /^White frost/ });
const words = (inside: Page | Locator) => inside.getByRole("textbox", { name: "Words" });

async function toIdeas(page: Page) {
  await page.getByRole("tab", { name: "Ideas" }).click();
}

test("the words of an idea are formatted with the keys, and its card shows them plain", async ({
  page,
}) => {
  await openScenes(page, noted("<p>White frost</p>"));
  await toIdeas(page);
  const inspector = await inspectIdea(page, card(page));
  const field = words(inspector);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+b");
  await expect(field.locator("strong, b")).toHaveText("White frost");
  // The tools stand before the text, as in the Jotter.
  await page.keyboard.press("Shift+Tab");
  const tools = inspector.getByRole("toolbar", { name: "Format of Words" });
  await expect(tools.getByRole("button", { name: "Clear the format" })).toBeFocused();
  await tools.getByRole("button", { name: "Quick colours" }).press("Enter");
  await tools.getByRole("button", { name: "Red text" }).press("Enter");
  await expect(field.locator("[style*=color]")).toHaveText("White frost");
  await field.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.type("On the pier");
  await expect(field.locator("p")).toHaveCount(2);
  await expect(card(page)).toContainText("On the pier");
  await expect(card(page).locator("strong, b, [style*=color]")).toHaveCount(0);
  await expectAccessible(page);

  await expectAutosaved(page);
  await page.reload();
  await toIdeas(page);
  const again = words(await inspectIdea(page, card(page)));
  await expect(again.locator("strong, b").first()).toHaveText("White frost");
  await expect(again.locator("[style*=color]").first()).toHaveText("White frost");
});

test("a note has the same format, wherever it is written", async ({ page }) => {
  await openScenes(page, noted("<p>White <b>frost</b></p>"));
  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByRole("button", { name: /^Note .*It snows/ }).press("Enter");
  const note = page.getByRole("textbox", { name: "Note on “It snows”" });
  await expect(note).toBeFocused();
  await expect(note.locator("strong, b")).toHaveText("frost");
  // The tools come below the text and stay in reach of the next Tab.
  const tools = page.getByRole("toolbar", { name: "Format of Note on “It snows”" });
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Tab");
  await expect(tools.getByRole("button", { name: "Bold" })).toBeFocused();
  await tools.getByRole("button", { name: "Italic" }).press("Enter");
  await expect(note.locator("em, i")).toHaveText(["White ", "frost"]);
  await expectAccessible(page);

  await toIdeas(page);
  const field = words(await inspectIdea(page, card(page)));
  await expect(field.locator("em, i")).not.toHaveCount(0);
  await expect(field.locator("strong, b")).toHaveText("frost");
  await button(page, "Promote to scene").click();
  await expect(page.getByText(/^New unplaced scene made: White frost/).first()).toBeVisible();
});

test("the words and their tools fit a window 320 pixels wide", async ({ page }) => {
  await openScenes(page, noted("<p>White <b>frost</b></p>"));
  await toIdeas(page);
  await inspectIdea(page, card(page));
  await page.setViewportSize({ width: 320, height: 640 });
  const field = words(page);
  await field.focus();
  await expect(field).toBeInViewport();
  const tools = page.getByRole("toolbar", { name: "Format of Words" });
  await expect
    .poll(async () => {
      const box = await tools.boundingBox();
      return box !== null && box.x >= 0 && box.x + box.width <= 320;
    })
    .toBe(true);
  await expectAccessible(page);
});

test("a resolved idea and the Inspector show the format, and Undo takes it back", async ({
  page,
}) => {
  await openScenes(page, noted("<p>White frost</p>"));
  await toIdeas(page);
  const inspector = await inspectIdea(page, card(page));
  await page.keyboard.press("ControlOrMeta+a");
  await inspector.getByRole("button", { name: "Bold", exact: true }).click();
  await expect(words(inspector).locator("strong, b")).toHaveText("White frost");
  await chooseInMenu(page, "Undo");
  await expect(words(inspector).locator("strong, b")).toHaveCount(0);
  await expect(words(inspector)).toHaveText("White frost");
  await chooseInMenu(page, "Redo");
  await expect(words(inspector).locator("strong, b")).toHaveText("White frost");
  await inspector.getByRole("button", { name: "Resolve", exact: true }).click();
  const resolved = page.getByRole("region", { name: "Resolved" });
  await expect(resolved.locator("b", { hasText: "White frost" })).toBeVisible();
});

test("lists and paragraphs of an idea look like that in each place", async ({ page }) => {
  const text = "<p>White frost</p><p>Second</p><ul><li><p>Cold</p></li><li><p>Wet</p></li></ul>";
  await openScenes(page, noted(text));
  await button(page, "Detail").click();
  await page
    .getByRole("button", { name: /^Notes on passages/ })
    .first()
    .press("Enter");
  /** Each item has its sign, no frame of its own, and stands below the paragraphs. */
  const expectShape = async (inside: Locator) => {
    const items = inside.locator("li").filter({ hasText: /^(Cold|Wet)$/ });
    await expect(items).toHaveCount(2);
    for (const item of await items.all()) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      await expect(item).toHaveCSS("display", "list-item");
      // oxlint-disable-next-line no-await-in-loop
      await expect(item).toHaveCSS("list-style-type", /disc|circle/);
      // oxlint-disable-next-line no-await-in-loop
      await expect(item).toHaveCSS("border-top-width", "0px");
    }
    const tops = await inside
      .locator("p, li:not(:has(p))")
      .filter({ hasText: /^(White frost|Second|Cold|Wet)$/ })
      .evaluateAll((lines) => lines.map((line) => line.getBoundingClientRect().top));
    expect(tops).toHaveLength(4);
    expect(tops.every((top, i) => i === 0 || top > tops[i - 1])).toBe(true);
  };
  const note = page.getByRole("textbox", { name: "Note on “It snows”" });
  await expectShape(note);
  await page.getByRole("button", { name: "“It snows”", exact: true }).press("Enter");
  const inScene = page.getByRole("region", { name: /^Scene Inspector/ });
  await inScene.getByRole("button", { name: "Notes (1)" }).press("Enter");
  await expectShape(inScene.getByRole("textbox", { name: "Note on “It snows”" }));
  await page.keyboard.press("Escape");

  await page.getByRole("tab", { name: "Text" }).click();
  await page.getByRole("button", { name: /^Note .*It snows/ }).press("Enter");
  await expectShape(note);

  await toIdeas(page);
  const inspector = await inspectIdea(page, card(page));
  await inspector.getByRole("button", { name: "Resolve", exact: true }).click();
  await expectShape(page.getByRole("region", { name: "Resolved" }));
});
