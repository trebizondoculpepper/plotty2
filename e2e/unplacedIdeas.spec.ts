import { expect, test, type Page } from "@playwright/test";
import { fromLines } from "../src/model/richText.ts";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { inspectorNamed } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { results, search } from "./search.ts";

const idea = (id: string, text: string, more: Partial<Idea> = {}): Idea => ({
  ...{
    id,
    text: fromLines(text),
    type: "event",
    x: null,
    y: null,
    where: "board",
    reason: "",
    color: null,
  },
  ...{ drawing: "", tags: [], passages: [], became: [], belongsTo: [] },
  ...more,
});

/** Glass is on the board and linked to Crow. Crow and Dust have no place there. */
const story = (): Story => ({
  ...example(),
  ideas: [
    idea("i1", "Glass", { x: 20, y: 20 }),
    idea("i2", "Crow\nIt sees all.", { color: "#cfe2f3" }),
    idea("i3", "Dust"),
  ],
  links: [{ between: ["i1", "i2"], label: "" }],
});

const list = (page: Page) => page.getByRole("region", { name: /^Unplaced ideas/ });
const cards = (page: Page) => page.locator(".react-flow__node");
const place = (name: string) => `Put on the board: ${name}`;

async function open(page: Page) {
  await openScenes(page, story());
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
}

test("ideas without a place wait in a list, and the keys put them on the board", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.clock.install();
  await open(page);
  await expect(cards(page)).toHaveCount(1);
  await expect(page.locator(".react-flow__edge")).toHaveCount(0);
  await expect(list(page).getByRole("heading")).toHaveText("Unplaced ideas (2)");
  await expect(list(page).getByRole("listitem").first()).toContainText("It sees all.");
  await expectAccessible(page);

  await button(page, place("Crow…")).press("Enter");
  await expectSaid(page, "Crow… is on the board.");
  await expect(cards(page)).toHaveCount(2);
  await expect(page.locator(".react-flow__edge")).toHaveCount(1);
  await expect(button(page, "Open Dust")).toBeFocused();
  await page.clock.runFor(1000);
  await button(page, place("Dust")).press("Enter");
  await expect(list(page)).toHaveCount(0);
  await page.clock.runFor(1000);
  await expect(cards(page).filter({ hasText: "Dust" })).toBeFocused();

  await chooseInMenu(page, "Undo");
  await expect(cards(page)).toHaveCount(2);
  await expect(list(page).getByRole("listitem")).toHaveCount(1);
});

test("the book can be linked from an unplaced idea, and unlinking leaves the idea there", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await open(page);
  await button(page, "Open Dust").press("Enter");
  const inspector = inspectorNamed(page, /^Idea Inspector/);
  await button(page, "Link to scene, chapter or book…").press("Enter");
  await page.keyboard.type("Whole");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(inspector.getByText("Whole book", { exact: true })).toBeVisible();
  await expectAccessible(page);
  await expectAutosaved(page);
  await page.reload();
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await expect(list(page).getByRole("listitem")).toHaveCount(2);
  await button(page, "Open Dust").press("Enter");
  await button(page, "Unlink Whole book").press("Enter");
  await expect(button(page, "Link to scene, chapter or book…")).toBeFocused();
  await expect(button(page, place("Dust"))).toBeAttached();
  await expect(cards(page)).toHaveCount(1);
});

test("search goes to an unplaced idea, and the list fits a narrow window", async ({ page }) => {
  await open(page);
  await search(page).fill("sees all");
  await results(page).first().click();
  await expect(button(page, "Open Crow…")).toBeFocused();
  await page.setViewportSize({ width: 320, height: 640 });
  await button(page, place("Dust")).scrollIntoViewIfNeeded();
  const box = await button(page, place("Dust")).boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
