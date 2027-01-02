import { expect, test, type Page } from "@playwright/test";
import { fromLines } from "../src/model/richText.ts";
import type { Belonging, Idea, Story } from "../src/model/story.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { inspectorNamed } from "./inspector.ts";
import { chooseInMenu } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const BLUE = LABELS.colors.find(({ name }) => name === "Blue")?.color ?? null;
const ASH: Belonging = { kind: "scene", id: "sash" };
const ARRIVAL: Belonging = { kind: "chapter", id: "carrival" };

const idea = (id: string, text: string, belongsTo: readonly Belonging[], more = {}): Idea => ({
  ...{
    id,
    text: fromLines(text),
    belongsTo,
    type: "event",
    x: 0,
    y: 0,
    where: "board",
    reason: "",
  },
  ...{ color: null, drawing: "", tags: [], passages: [], became: [] },
  ...more,
});

/** Two ideas of Ash that begin alike, one that is resolved, and one of its chapter. */
const story = (): Story => ({
  ...example(),
  ideas: [
    idea("i1", "Fog\nAt the harbour\nBefore dawn", [ASH]),
    idea("i2", "Fog\nIn the wood", [ASH], { x: 300, color: BLUE }),
    idea("i3", "Frost", [ASH, ARRIVAL], { where: "retired", type: "location" }),
    idea("i4", "Bells", [ARRIVAL], { x: 600 }),
    idea("i5", "Thorn", [{ kind: "scene", id: "srose" }], { x: 900 }),
  ],
});

const scene = (page: Page) => inspectorNamed(page, /^Scene Inspector/);
const chapter = (page: Page) => inspectorNamed(page, /^Chapter Inspector/);
const ideaInspector = (page: Page) => inspectorNamed(page, /^Idea Inspector/);
const part = (inspector: ReturnType<typeof scene>) =>
  inspector.getByRole("region", { name: /^Linked ideas/ });
const cards = (inspector: ReturnType<typeof scene>) => part(inspector).getByRole("listitem");
const heading = (inspector: ReturnType<typeof scene>) =>
  part(inspector).getByRole("button", { name: /^Linked ideas/ });

async function openAsh(page: Page) {
  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  await expect(scene(page)).toBeVisible();
}

async function openArrival(page: Page) {
  await button(page, "Menu of Arrival").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
  await expect(chapter(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1100 });
  await page.clock.install();
  await openScenes(page, story());
});

test("a scene lists its ideas, shows their notes, and opens them", async ({ page }) => {
  await openAsh(page);
  await expect(heading(scene(page))).toHaveText(/Linked ideas \(2\)$/);
  await expect(cards(scene(page))).toHaveCount(2);
  await expect(cards(scene(page)).first().getByText("Event", { exact: true })).toBeVisible();
  await expect(cards(scene(page)).last()).toContainText("Event. Coloured Blue");
  await expect(part(scene(page))).not.toContainText("Bells");
  const fog = button(page, "Fog… At the harbour Before dawn");
  await expect(fog).toHaveAttribute("aria-expanded", "false");
  await fog.press("Enter");
  await expect(fog).toHaveAttribute("aria-expanded", "true");
  await expect(cards(scene(page)).first()).toContainText("At the harbour\nBefore dawn");
  await expectAccessible(page);

  const open = button(page, "Open Fog… In the wood");
  await open.press("Enter");
  const words = ideaInspector(page).getByRole("textbox", { name: "Words" });
  await expect(words).toBeFocused();
  await expect(words.locator("p")).toHaveText(["Fog", "In the wood"]);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("one is unlinked and stays an idea, and Undo brings the link back", async ({ page }) => {
  await openAsh(page);
  await button(page, "Unlink Fog… At the harbour Before dawn").press("Enter");
  await expectSaid(page, "Fog… At the harbour Before dawn is no longer linked directly to “Ash”.");
  await expect(cards(scene(page))).toHaveCount(1);
  // Alone it needs no more than its title, and the next key is about it.
  await expect(button(page, "Fog…")).toBeFocused();
  await page.clock.runFor(1000);
  await button(page, "Unlink Fog…").click();
  await expect(cards(scene(page))).toHaveCount(0);
  await expect(button(page, "Add note…")).toBeFocused();
  await expect(heading(scene(page))).toHaveText(/Linked ideas$/);
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Undo");
  await expect(cards(scene(page))).toHaveCount(2);
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(4);
});

test("a chapter gets a new idea and one that is there, without “Save”", async ({ page }) => {
  await openArrival(page);
  // Only its own, and not those of its scenes.
  await expect(cards(chapter(page))).toHaveCount(1);
  await expect(cards(chapter(page))).toContainText("Bells");
  await button(page, "Add note…").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: "Note", exact: true }).fill("Snowfall\nAll night");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expectSaid(
    page,
    "Note added to “Arrival”. It is in Ideas too, without a place on the board.",
  );
  await expect(button(page, "Add note…")).toBeFocused();
  await page.clock.runFor(1000);

  await button(page, "Link existing idea…").press("Enter");
  await expect(dialog.getByRole("radio", { name: /^Bells/ })).toBeDisabled();
  await dialog.getByRole("radio", { name: /In the wood/ }).check();
  await page.keyboard.press("Enter");
  await expect(button(page, "Link existing idea…")).toBeFocused();
  await expect(cards(chapter(page))).toHaveCount(3);
  await expect(heading(chapter(page))).toHaveText(/\(3\)$/);
  await expectAccessible(page);
  // Both are in the story already.
  await button(page, "Cancel").click();
  await openArrival(page);
  await expect(cards(chapter(page))).toHaveCount(3);
});

test("a resolved idea waits in a part of its own, is read there, and reopened", async ({
  page,
}) => {
  await openAsh(page);
  const resolved = part(scene(page)).getByRole("button", { name: "Resolved (1)" });
  await expect(resolved).toHaveAttribute("aria-expanded", "false");
  await expect(part(scene(page))).not.toContainText("Frost");
  await resolved.press("Enter");
  await expect(cards(scene(page))).toHaveCount(3);
  await button(page, "Open Frost").press("Enter");
  await expect(ideaInspector(page)).toBeFocused();
  await expect(ideaInspector(page)).toContainText("Frost");
  await expect(ideaInspector(page).getByRole("textbox")).toHaveCount(0);
  await expectAccessible(page);

  await ideaInspector(page).getByRole("button", { name: "Reopen" }).press("Enter");
  const words = ideaInspector(page).getByRole("textbox", { name: "Words" });
  await expect(words).toBeFocused();
  await expect(words).toHaveText("Frost");
  await expect(page.getByText("Frost reopened.").first()).toBeAttached();
  // Its link to the chapter is there as well.
  await expect(
    ideaInspector(page)
      .getByRole("region", { name: /^Linked scenes, chapters and book/ })
      .getByRole("listitem"),
  ).toHaveCount(2);
  // The card moved up meanwhile, so the heading has the focus.
  await page.keyboard.press("Escape");
  await expect(heading(scene(page))).toBeFocused();
  await expect(heading(scene(page))).toHaveText(/\(3\)$/);
  await expect(resolved).toHaveCount(0);

  // Now it is one like the others, whose Inspector goes when it is resolved.
  await button(page, "Open Frost").click();
  await ideaInspector(page).getByRole("button", { name: "Resolve" }).click();
  await expect(ideaInspector(page)).toHaveCount(0);
  await expect(resolved).toBeVisible();
});

test("resolving gives the focus back to the Inspector that the idea was opened from", async ({
  page,
}) => {
  // One in another view has the same buttons, out of sight.
  await openAsh(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(scene(page)).toBeHidden();
  await page.getByRole("option", { name: /^Rose/ }).dblclick();
  await expect(cards(scene(page))).toHaveCount(1);
  await button(page, "Open Thorn").press("Enter");
  await ideaInspector(page).getByRole("button", { name: "Resolve" }).press("Enter");
  await expect(ideaInspector(page)).toHaveCount(0);
  await expect(heading(scene(page))).toBeFocused();
});

test("folded, it stays so after a reload, in both kinds of Inspector", async ({ page }) => {
  await openAsh(page);
  await heading(scene(page)).click();
  await expect(cards(scene(page))).toHaveCount(0);
  await expect(heading(scene(page))).toHaveAttribute("aria-expanded", "false");
  await page.clock.runFor(2000);
  await expectAutosaved(page);
  await page.reload();
  await openArrival(page);
  await expect(heading(chapter(page))).toHaveAttribute("aria-expanded", "false");
  await heading(chapter(page)).press("Enter");
  await expect(cards(chapter(page))).toHaveCount(1);
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("everything fits, and works with a tap", async ({ page }) => {
    await openAsh(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await button(page, "Fog… In the wood").tap();
    await expect(cards(scene(page)).last()).toContainText("In the wood");
    for (const name of ["Unlink Fog… In the wood", "Link existing idea…"]) {
      const box = await button(page, name).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(24);
      expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
    }
    await expectAccessible(page);
    await button(page, "Unlink Fog… In the wood").tap();
    await expect(cards(scene(page))).toHaveCount(1);
  });
});

for (const skin of SKIN_NAMES) {
  test(`the cards can be read in ${skin}`, async ({ page }) => {
    await choose(page, skin);
    await openAsh(page);
    await part(scene(page)).getByRole("button", { name: "Resolved (1)" }).click();
    await button(page, "Fog… In the wood").click();
    await expectAccessible(page);
  });
}

test("card icons sit at the top right and explain both actions", async ({ page }) => {
  await choose(page, "Typewriter");
  await openAsh(page);
  const card = cards(scene(page)).first();
  const open = card.getByRole("button", { name: /^Open / });
  const unlink = card.getByRole("button", { name: /^Unlink / });
  const bounds = await card.boundingBox();
  const first = await open.boundingBox();
  const last = await unlink.boundingBox();
  if (!bounds || !first || !last) throw new Error("Missing idea controls");
  expect(first.y).toBe(last.y);
  expect(first.y - bounds.y).toBeLessThan(12);
  expect(first.x + first.width).toBeLessThanOrEqual(last.x);
  expect(bounds.x + bounds.width - last.x - last.width).toBeLessThan(16);
  await page.mouse.move(0, 0);
  await page.clock.runFor(1000);
  await open.hover();
  await page.clock.runFor(650);
  await expect(page.getByText("Open idea", { exact: true })).toBeVisible();
  await open.focus();
  await page.keyboard.press("Tab");
  await expect(unlink).toBeFocused();
  await expect(page.getByText("Unlink idea", { exact: true })).toBeVisible();
});
