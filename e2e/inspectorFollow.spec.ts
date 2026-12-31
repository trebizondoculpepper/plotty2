import { expect, test, type Page } from "@playwright/test";
import type { Idea } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { chapterBox, chapterChooser, closeChapterList } from "./chapterBar.ts";
import { inspectorNamed, keepAcross } from "./inspector.ts";
import { expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const scene = (page: Page, name: string) =>
  inspectorNamed(page, new RegExp(`^Scene Inspector: .* — ${name}$`));
const named = (page: Page, kind: string, name: string) =>
  inspectorNamed(page, new RegExp(`^${kind} Inspector: .*${name}`));
const follow = (inspector: ReturnType<typeof scene>) =>
  inspector.getByRole("button", { name: /^Follow selection/ });
const all = (page: Page) => page.locator("[data-inspector]");

const idea = (id: string, text: string, x: number): Idea => ({
  ...{ id, text, x, y: 0, type: "event", where: "board", reason: "", belongsTo: [] },
  ...{ color: null, drawing: "", tags: [], passages: [], became: [] },
});

const story = () => ({
  ...example(),
  ideas: [idea("i1", "Bells", 0), idea("i2", "Frost", 300), idea("i3", "Thorn", 600)],
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await openScenes(page, story());
});

async function openScene(page: Page, name: string) {
  await page.getByRole("row", { name, exact: true }).press("Enter");
  await expect(scene(page, name)).toBeVisible();
}

test("one scene is held beside one that follows, also in another view", async ({ page }) => {
  await openScene(page, "Ash");
  await expect(follow(scene(page, "Ash"))).toHaveAttribute("aria-pressed", "false");
  await keepAcross(scene(page, "Ash"));
  await scene(page, "Ash")
    .getByRole("button", { name: /to the left$/ })
    .click();
  await openScene(page, "Snow");
  await keepAcross(scene(page, "Snow"));
  const button = follow(scene(page, "Snow"));
  await button.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(button).toBeFocused();
  await expectAccessible(page);

  await tab(page, "Wheel").click();
  const rose = page.locator('[data-scene="srose"]').first();
  await rose.hover();
  await expect(scene(page, "Snow")).toBeVisible();
  await rose.dispatchEvent("click");
  await expect(scene(page, "Rose")).toBeVisible();
  await expect(scene(page, "Ash")).toBeVisible();
  // The one that is held has this scene already.
  await page.locator('[data-scene="sash"]').first().dispatchEvent("click");
  await expect(scene(page, "Rose")).toBeVisible();
  await expect(all(page)).toHaveCount(2);

  // Only one of a kind follows.
  await follow(scene(page, "Ash")).press("Space");
  await expect(follow(scene(page, "Rose"))).toHaveAttribute("aria-pressed", "false");
  await page.locator('[data-scene="ssnow"]').first().dispatchEvent("click");
  await expect(scene(page, "Snow")).toBeVisible();
  await expect(scene(page, "Rose")).toBeVisible();
  await expectCan(page, "Undo", false);
});

test("the one from above the view can be held, and then the button opens another", async ({
  page,
}) => {
  const above = page.getByRole("button", { name: "Scene Inspector", exact: true });
  const row = (name: string) => page.getByRole("row", { name, exact: true });
  await row("Ash").dispatchEvent("click");
  await above.click();
  await expect(follow(scene(page, "Ash"))).toHaveAttribute("aria-pressed", "true");
  await follow(scene(page, "Ash")).press("Enter");
  await expect(above).toHaveAttribute("aria-expanded", "false");
  await row("Snow").dispatchEvent("click");
  await expect(scene(page, "Ash")).toBeVisible();
  await above.click();
  await expect(follow(scene(page, "Snow"))).toHaveAttribute("aria-pressed", "true");
  await expect(all(page)).toHaveCount(2);
});

test("one that waits for a scene has nothing to stay with", async ({ page }) => {
  await page.getByRole("row", { name: "Ash", exact: true }).dispatchEvent("click");
  await page.getByRole("button", { name: "Scene Inspector", exact: true }).click();
  await expect(follow(scene(page, "Ash"))).toBeVisible();
  await page.getByRole("row", { name: "Ash", exact: true }).press("Delete");
  await expect(all(page)).toContainText("Click a scene");
  await expect(page.getByRole("button", { name: /^Follow selection/ })).toHaveCount(0);
});

test("one of an idea follows the cards", async ({ page }) => {
  await tab(page, "Ideas").click();
  const card = (name: string) => page.locator(".react-flow__node", { hasText: name });
  await card("Bells").dblclick();
  const at = (name: string) => named(page, "Idea", name);
  await follow(at("Bells")).click();
  await card("Frost").focus();
  await page.keyboard.press("Enter");
  await expect(at("Frost")).toBeVisible();
  await expect(card("Frost")).toBeFocused();
  // Taking one out of the selection selects nothing.
  await card("Thorn").click({ modifiers: ["Shift"] });
  await expect(at("Thorn")).toBeVisible();
  await card("Frost").click({ modifiers: ["Shift"] });
  await expect(at("Thorn")).toBeVisible();
  // A double click opens one that stays, and the one that follows goes back.
  await card("Bells").dblclick();
  await expect(all(page)).toHaveCount(2);
  await expect(follow(at("Bells"))).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("tab", { name: "Thorn", exact: true }).click();
  await expect(follow(at("Thorn"))).toHaveAttribute("aria-pressed", "true");
});

test("one of a tag follows the library", async ({ page }) => {
  await tab(page, "Tags").click();
  await button(page, "+ New tag").click();
  await page.getByRole("textbox", { name: "Name of the new tag" }).fill("Mara");
  await page.keyboard.press("Enter");
  await button(page, "+ New tag").click();
  await page.getByRole("textbox", { name: "Name of the new tag" }).fill("Odo");
  await page.keyboard.press("Enter");
  const tag = (name: string) => page.locator("button[data-tag]", { hasText: name });
  await tag("Mara").dblclick();
  const inspector = inspectorNamed(page, /^Tag Inspector/);
  const name = inspector.getByRole("textbox", { name: "Name", exact: true });
  await expect(name).toHaveValue("Mara");
  await follow(inspector).click();
  await tag("Odo").press("Enter");
  await expect(name).toHaveValue("Odo");
  await expect(tag("Odo")).toBeFocused();
  await expect(all(page)).toHaveCount(1);
});

test("one of a chapter follows the list above, and keeps changes that aren’t saved", async ({
  page,
}) => {
  await button(page, "Menu of Storm").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
  const storm = named(page, "Chapter", "Storm");
  await follow(storm).click();
  const title = page.getByRole("textbox", { name: "Title", exact: true });
  await title.fill("Thunder");
  const choose = async (name: string) => {
    await chapterChooser(page).click();
    await chapterBox(page, name).press("Space");
    await closeChapterList(page);
  };
  await choose("Arrival");
  await expect(storm.getByRole("alert")).toContainText(
    "Some changes aren’t saved, so this stays here. With “Save” or “Cancel” it goes to “Arrival”.",
  );
  await expect(title).toHaveValue("Thunder");
  await expectAccessible(page);
  await button(page, "Save").click();
  await expect(named(page, "Chapter", "Arrival")).toBeVisible();
  await expect(title).toBeFocused();
  await expect(title).toHaveValue("Arrival");
  await choose("Thunder");
  await expect(title).toHaveValue("Thunder");
  // A question whether to give up changes ends when there are none, and doesn’t come back.
  await title.fill("Lightning");
  await button(page, "Close Chapter Inspector").click();
  await expect(page.getByText("Some changes aren’t saved.")).toBeVisible();
  await title.fill("Thunder");
  await expect(page.getByText("Some changes aren’t saved.")).toHaveCount(0);
  await expect(title).toBeFocused();
  await expect(button(page, "Save")).toBeVisible();
  // Opened from its menu while it is changed, it keeps the changes, and gives them to no other.
  await title.fill("Lightning");
  await button(page, "Menu of Thunder").press("Enter");
  await page.getByRole("menuitem", { name: "Chapter Inspector", exact: true }).press("Enter");
  await expect(all(page)).toHaveCount(1);
  await expect(title).toHaveValue("Lightning");
  await title.fill("Thunder");
  // Without it, it stays.
  await follow(named(page, "Chapter", "Thunder")).click();
  await choose("Home");
  await expect(title).toHaveValue("Thunder");
  await expect(all(page)).toHaveCount(1);
});

test.describe("with a finger, in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("the button fits, and does the same", async ({ page }) => {
    await openScene(page, "Ash");
    await page.setViewportSize({ width: 320, height: 640 });
    const inspector = scene(page, "Ash");
    // A window this small has no docks to move it to.
    await expect(inspector.getByRole("button", { name: /to the left$/ })).toHaveCount(0);
    for (const each of await inspector.locator('[data-part="caption"] button').all()) {
      await expect(each).toBeInViewport({ ratio: 1 });
    }
    const box = await follow(inspector).boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(24);
    expect(box?.height).toBeGreaterThanOrEqual(24);
    await follow(inspector).tap();
    await expect(follow(inspector)).toHaveAttribute("aria-pressed", "true");
    await expectAccessible(page);
  });
});
